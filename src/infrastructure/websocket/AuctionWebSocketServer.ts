import { WebSocketServer, WebSocket } from "ws";
import { JoinAuctionUseCase } from "../../application/use-cases/JoinAuctionUseCase";
import { PlaceBidUseCase } from "../../application/use-cases/PlaceBidUseCase";
import { CloseAuctionUseCase } from "../../application/use-cases/CloseAuctionUseCase";
import { DisconnectParticipantUseCase } from "../../application/use-cases/DisconnectParticipantUseCase";
import { AuctionDomainService } from "../../domain/services/AuctionDomainService";
import { MysqlAuctionRepository } from "../database/MysqlAuctionRepository";
import { ServerEvent } from "../../application/dtos/AuctionDtos";
import { ValidationError } from "../../shared/errors/AppErrors";

interface ClientSession {
  userId:   string;
  nickname: string;
}

export class AuctionWebSocketServer {
  private readonly wss: WebSocketServer;
  private readonly clients = new Map<WebSocket, ClientSession>();
  private auctionTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    port: number,
    private readonly joinUseCase:       JoinAuctionUseCase,
    private readonly placeBidUseCase:   PlaceBidUseCase,
    private readonly closeUseCase:      CloseAuctionUseCase,
    private readonly disconnectUseCase: DisconnectParticipantUseCase,
    private readonly auctionService:    AuctionDomainService,
    private readonly auctionRepo:       MysqlAuctionRepository
  ) {
    this.wss = new WebSocketServer({ port });
    this.wss.on("connection", (ws) => this.handleConnection(ws));
    console.log(`🚀 WebSocket server running on ws://localhost:${port}`);
  }

  private handleConnection(ws: WebSocket): void {
    console.log("🔌 New client connected");
    ws.on("message", (raw) => this.handleMessage(ws, raw.toString()));
    ws.on("close",   () => this.handleDisconnect(ws));
    ws.on("error",   (err) => console.error("WS error:", err.message));
  }

  private handleMessage(ws: WebSocket, raw: string): void {
    let msg: { type: string; [key: string]: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return this.sendTo(ws, { type: "error", data: { message: "Invalid JSON" } });
    }

    switch (msg.type) {
      case "join":
        this.handleJoin(ws, msg as any).catch(console.error);
        break;
      case "place_bid":
        this.handleBid(ws, msg as any).catch(console.error);
        break;
      default:
        this.sendTo(ws, { type: "error", data: { message: `Unknown event: ${msg.type}` } });
    }
  }

  private async handleDisconnect(ws: WebSocket): Promise<void> {
    const session = this.clients.get(ws);
    if (!session) return;
    this.clients.delete(ws);
    const event = await this.disconnectUseCase.execute(session.userId, this.clients.size);
    console.log(`❌ ${session.nickname} disconnected`);
    this.broadcast(event);
  }

  private async handleJoin(ws: WebSocket, msg: { userId: string; nickname: string; avatarUrl?: string }): Promise<void> {
    try {
      if (!msg.userId || !msg.nickname) throw new ValidationError("userId and nickname are required");

      const result = await this.joinUseCase.execute(
        { userId: msg.userId, nickname: msg.nickname, avatarUrl: msg.avatarUrl },
        this.clients.size + 1
      );

      this.clients.set(ws, { userId: msg.userId, nickname: msg.nickname });
      console.log(`✅ ${msg.nickname} (${msg.userId}) joined`);

      this.sendTo(ws, result.stateEvent);
      this.broadcast(result.broadcastEvent);

      if (result.shouldStartAuction) {
        const auction = await this.auctionRepo.findWaiting();
        if (auction) {
          this.startAuction(auction.id, auction.productName, auction.lotNumber);
        } else {
          this.startAuction(null, "Subasta en Vivo", "0000");
        }
      }
    } catch (err) {
      const message = err instanceof ValidationError ? err.message : "Join failed";
      this.sendTo(ws, { type: "error", data: { message } });
    }
  }

  private async handleBid(ws: WebSocket, msg: { amount: number }): Promise<void> {
    const session = this.clients.get(ws);
    if (!session) return this.sendTo(ws, { type: "error", data: { message: "Not authenticated" } });

    try {
      const result = await this.placeBidUseCase.execute(
        { amount: msg.amount },
        session.userId,
        session.nickname
      );

      if (result.accepted && result.broadcastEvent) {
        console.log(`💰 Bid accepted: ${session.nickname} -> $${msg.amount}`);
        this.broadcast(result.broadcastEvent);
      } else if (result.rejectEvent) {
        this.sendTo(ws, result.rejectEvent);
      }
    } catch (err) {
      this.sendTo(ws, { type: "error", data: { message: "Bid failed" } });
    }
  }

  private startAuction(auctionId: string | null, productName: string, lotNumber: string): void {
    this.auctionService.start(auctionId ?? "", productName, lotNumber);
    console.log(`🏁 Auction started! Product: ${productName} (Lot #${lotNumber})`);

    const state = this.auctionService.getState();
    this.broadcast({
      type: "auction_started",
      data: {
        auctionId:       state.auctionId,
        product:         state.productName  ?? "",
        lotNumber:       state.lotNumber    ?? "",
        startingPrice:   state.currentPrice,
        durationSeconds: state.timeRemaining,
      },
    });

    this.auctionTimer = setInterval(async () => {
      this.auctionService.decrementTimer();
      const current = this.auctionService.getState();

      if (this.auctionService.shouldBroadcastTick()) {
        this.broadcast({ type: "timer_tick", data: { timeRemaining: current.timeRemaining } });
      }

      if (this.auctionService.isTimeUp()) {
        clearInterval(this.auctionTimer!);
        this.auctionTimer = null;
        try {
          const closedEvent = await this.closeUseCase.execute();
          console.log(`🏆 Winner: ${closedEvent.data.winnerNickname} - $${closedEvent.data.finalPrice}`);
          this.broadcast(closedEvent);
        } catch (err) {
          console.error("Error closing auction:", err);
        }
      }
    }, 1000);
  }

  private broadcast(event: ServerEvent): void {
    const msg = JSON.stringify(event);
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) client.send(msg);
    });
  }

  private sendTo(ws: WebSocket, event: ServerEvent): void {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(event));
  }
}