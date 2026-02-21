import Database from "better-sqlite3";
import { AuctionResult } from "../../domain/entities/AuctionResult";
import { IAuctionResultRepository } from "../../domain/repositories/IAuctionResultRepository";

export class SqliteAuctionResultRepository implements IAuctionResultRepository {
  private readonly stmtInsert: Database.Statement;
  private readonly stmtFindLatest: Database.Statement;

  constructor(private readonly db: Database.Database) {
    this.stmtInsert = db.prepare(`
      INSERT INTO auction_results
        (id, winner_user_id, final_price, total_bids, total_participants, started_at, ended_at)
      VALUES
        (@id, @winnerUserId, @finalPrice, @totalBids, @totalParticipants, @startedAt, @endedAt)
    `);

    this.stmtFindLatest = db.prepare(`
      SELECT * FROM auction_results ORDER BY ended_at DESC LIMIT 1
    `);
  }

  save(result: AuctionResult): void {
    this.stmtInsert.run({
      id: result.id,
      winnerUserId: result.winnerUserId,
      finalPrice: result.finalPrice,
      totalBids: result.totalBids,
      totalParticipants: result.totalParticipants,
      startedAt: result.startedAt,
      endedAt: result.endedAt,
    });
  }

  findLatest(): AuctionResult | null {
    return (this.stmtFindLatest.get() as AuctionResult) ?? null;
  }
}
