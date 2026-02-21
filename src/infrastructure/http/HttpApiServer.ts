import http, { IncomingMessage, ServerResponse } from "http";
import { GetParticipantsUseCase } from "../../application/use-cases/GetParticipantsUseCase";
import { UploadAvatarUseCase } from "../../application/use-cases/UploadAvatarUseCase";
import { AuctionDomainService } from "../../domain/services/AuctionDomainService";
import { IAuctionResultRepository } from "../../domain/repositories/IAuctionResultRepository";
import { ValidationError } from "../../shared/errors/AppErrors";

export class HttpApiServer {
  private readonly server: http.Server;

  constructor(
    port: number,
    private readonly getParticipantsUseCase: GetParticipantsUseCase,
    private readonly uploadAvatarUseCase:     UploadAvatarUseCase,
    private readonly auctionService:          AuctionDomainService,
    private readonly auctionResultRepo:       IAuctionResultRepository
  ) {
    this.server = http.createServer((req, res) => this.handleRequest(req, res));
    this.server.listen(port, () => {
      console.log(`🌐 HTTP API running on http://localhost:${port}`);
    });
  }

  private async handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }

    const route = `${req.method} ${req.url?.split("?")[0]}`;

    try {
      switch (route) {
        case "GET /participants":
          res.writeHead(200);
          res.end(JSON.stringify({ success: true, data: await this.getParticipantsUseCase.execute() }));
          break;

        case "GET /state":
          res.writeHead(200);
          res.end(JSON.stringify({ success: true, data: this.auctionService.getState() }));
          break;

        case "GET /result":
          res.writeHead(200);
          res.end(JSON.stringify({ success: true, data: await this.auctionResultRepo.findLatest() }));
          break;

        case "POST /avatar/upload":
          await this.handleAvatarUpload(req, res);
          break;

        default:
          res.writeHead(404);
          res.end(JSON.stringify({ success: false, error: "Route not found" }));
      }
    } catch (err) {
      const isValidation = err instanceof ValidationError;
      res.writeHead(isValidation ? 400 : 500);
      res.end(JSON.stringify({ success: false, error: err instanceof Error ? err.message : "Internal server error" }));
    }
  }

  private async handleAvatarUpload(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const contentType = req.headers["content-type"] ?? "";
    if (!contentType.includes("multipart/form-data")) {
      res.writeHead(400);
      res.end(JSON.stringify({ success: false, error: "Expected multipart/form-data" }));
      return;
    }

    const busboy = (await import("busboy")).default;
    const bb = busboy({ headers: req.headers, limits: { fileSize: 5 * 1024 * 1024 } });

    let userId = "", mimeType = "", fileSize = 0;
    let buffer: Buffer | null = null;

    bb.on("field", (name: string, value: string) => { if (name === "userId") userId = value; });
    bb.on("file", (_: string, file: NodeJS.ReadableStream, info: { mimeType: string }) => {
      mimeType = info.mimeType;
      const chunks: Buffer[] = [];
      file.on("data", (chunk: Buffer) => { chunks.push(chunk); fileSize += chunk.length; });
      file.on("end", () => { buffer = Buffer.concat(chunks); });
    });

    bb.on("finish", async () => {
      try {
        if (!userId) throw new ValidationError("userId field is required");
        if (!buffer) throw new ValidationError("avatar file is required");
        const result = await this.uploadAvatarUseCase.execute({ userId, buffer, mimeType, sizeBytes: fileSize });
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: result }));
      } catch (err) {
        res.writeHead(err instanceof ValidationError ? 400 : 500);
        res.end(JSON.stringify({ success: false, error: err instanceof Error ? err.message : "Upload failed" }));
      }
    });

    req.pipe(bb);
  }
}
