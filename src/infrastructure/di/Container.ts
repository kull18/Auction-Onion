import { getDatabase } from "../database/DatabaseConnection";
import { MysqlParticipantRepository } from "../database/MysqlParticipantRepository";
import { MysqlBidRepository } from "../database/MysqlBidRepository";
import { MysqlAuctionResultRepository } from "../database/MysqlAuctionResultRepository";
import { MysqlAuctionRepository } from "../database/MysqlAuctionRepository";
import { AuctionDomainService } from "../../domain/services/AuctionDomainService";
import { JoinAuctionUseCase } from "../../application/use-cases/JoinAuctionUseCase";
import { PlaceBidUseCase } from "../../application/use-cases/PlaceBidUseCase";
import { CloseAuctionUseCase } from "../../application/use-cases/CloseAuctionUseCase";
import { DisconnectParticipantUseCase } from "../../application/use-cases/DisconnectParticipantUseCase";
import { GetParticipantsUseCase } from "../../application/use-cases/GetParticipantsUseCase";
import { UploadAvatarUseCase } from "../../application/use-cases/UploadAvatarUseCase";
import { CloudinaryService } from "../cloudinary/CloudinaryService";
import { AuctionWebSocketServer } from "../websocket/AuctionWebSocketServer";
import { HttpApiServer } from "../http/HttpApiServer";

export function bootstrap(): void {
  // ── Infrastructure: MySQL ───────────────────────────────────────────────────
  const pool              = getDatabase();
  const participantRepo   = new MysqlParticipantRepository(pool);
  const bidRepo           = new MysqlBidRepository(pool);
  const auctionResultRepo = new MysqlAuctionResultRepository(pool);
  const auctionRepo       = new MysqlAuctionRepository(pool);

  // ── Infrastructure: Cloudinary ──────────────────────────────────────────────
  const cloudinaryService = new CloudinaryService();

  // ── Domain ──────────────────────────────────────────────────────────────────
  const auctionDomainService = new AuctionDomainService();

  // ── Application: Use cases ──────────────────────────────────────────────────
  const joinUseCase         = new JoinAuctionUseCase(participantRepo, auctionDomainService);
  const placeBidUseCase     = new PlaceBidUseCase(bidRepo, auctionDomainService);
  const closeUseCase        = new CloseAuctionUseCase(auctionResultRepo, bidRepo, participantRepo, auctionDomainService);
  const disconnectUseCase   = new DisconnectParticipantUseCase(participantRepo);
  const getParticipants     = new GetParticipantsUseCase(participantRepo);
  const uploadAvatarUseCase = new UploadAvatarUseCase(cloudinaryService, participantRepo);

  // ── Infrastructure: Servers ─────────────────────────────────────────────────
  new AuctionWebSocketServer(8080, joinUseCase, placeBidUseCase, closeUseCase, disconnectUseCase, auctionDomainService, auctionRepo);
  new HttpApiServer(3000, getParticipants, uploadAvatarUseCase, auctionDomainService, auctionResultRepo, auctionRepo, cloudinaryService);
}
