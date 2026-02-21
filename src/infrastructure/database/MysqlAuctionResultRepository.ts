import { Pool } from "mysql2/promise";
import { AuctionResult } from "../../domain/entities/AuctionResult";
import { IAuctionResultRepository } from "../../domain/repositories/IAuctionResultRepository";

export class MysqlAuctionResultRepository implements IAuctionResultRepository {
  constructor(private readonly pool: Pool) {}

  async save(result: AuctionResult): Promise<void> {
    await this.pool.execute(
      `INSERT INTO auction_results
         (id, winner_user_id, final_price, total_bids, total_participants, started_at, ended_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        result.id,
        result.winnerUserId,
        result.finalPrice,
        result.totalBids,
        result.totalParticipants,
        result.startedAt,
        result.endedAt,
      ]
    );
  }

  async findLatest(): Promise<AuctionResult | null> {
    const [rows] = await this.pool.execute<any[]>(
      `SELECT * FROM auction_results ORDER BY ended_at DESC LIMIT 1`
    );
    return rows.length > 0 ? (rows[0] as AuctionResult) : null;
  }
}
