import { Pool } from "mysql2/promise";
import { AuctionResult } from "../../domain/entities/AuctionResult";
import { IAuctionResultRepository } from "../../domain/repositories/IAuctionResultRepository";

export class MysqlAuctionResultRepository implements IAuctionResultRepository {
  constructor(private readonly pool: Pool) {}

async save(result: AuctionResult): Promise<void> {
    const toMysqlDate = (iso: string) => iso.slice(0, 19).replace('T', ' ');
    await this.pool.execute(
      `INSERT INTO auction_results
         (id, auction_id, winner_user_id, final_price, total_bids, total_participants, started_at, ended_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        result.id,
        result.auctionId,
        result.winnerUserId,
        result.finalPrice,
        result.totalBids,
        result.totalParticipants,
        toMysqlDate(result.startedAt),
        toMysqlDate(result.endedAt),
      ]
    );
}

  async findLatest(): Promise<AuctionResult | null> {
    const [rows] = await this.pool.execute<any[]>(
      `SELECT
         id, auction_id AS auctionId, winner_user_id AS winnerUserId,
         final_price AS finalPrice, total_bids AS totalBids,
         total_participants AS totalParticipants, started_at AS startedAt,
         ended_at AS endedAt
       FROM auction_results
       ORDER BY ended_at DESC LIMIT 1`
    );
    return rows.length > 0 ? (rows[0] as AuctionResult) : null;
  }

  async findByAuctionId(auctionId: string): Promise<AuctionResult | null> {
    const [rows] = await this.pool.execute<any[]>(
      `SELECT
         id, auction_id AS auctionId, winner_user_id AS winnerUserId,
         final_price AS finalPrice, total_bids AS totalBids,
         total_participants AS totalParticipants, started_at AS startedAt,
         ended_at AS endedAt
       FROM auction_results
       WHERE auction_id = ?
       LIMIT 1`,
      [auctionId]
    );
    return rows.length > 0 ? (rows[0] as AuctionResult) : null;
  }
}