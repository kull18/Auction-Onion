import { Pool } from "mysql2/promise";
import { Bid } from "../../domain/entities/Bid";
import { IBidRepository } from "../../domain/repositories/IBidRepository";

export class MysqlBidRepository implements IBidRepository {
  constructor(private readonly pool: Pool) {}

  async save(bid: Bid): Promise<void> {
    const toMysqlDate = (iso: string) => iso.slice(0, 19).replace('T', ' ');
    await this.pool.execute(
      `INSERT INTO bids (id, auction_id, user_id, amount, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [bid.id, bid.auctionId, bid.userId, bid.amount, bid.status, toMysqlDate(bid.createdAt)]
    );
  }

  async countAccepted(): Promise<number> {
    const [rows] = await this.pool.execute<any[]>(
      `SELECT COUNT(*) AS total FROM bids WHERE status = 'accepted'`
    );
    return (rows[0] as { total: number }).total;
  }

  async countAcceptedByAuction(auctionId: string): Promise<number> {
    const [rows] = await this.pool.execute<any[]>(
      `SELECT COUNT(*) AS total FROM bids WHERE status = 'accepted' AND auction_id = ?`,
      [auctionId]
    );
    return (rows[0] as { total: number }).total;
  }
}