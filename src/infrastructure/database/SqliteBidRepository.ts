import Database from "better-sqlite3";
import { Bid } from "../../domain/entities/Bid";
import { IBidRepository } from "../../domain/repositories/IBidRepository";

export class SqliteBidRepository implements IBidRepository {
  private readonly stmtInsert: Database.Statement;
  private readonly stmtCountAccepted: Database.Statement;

  constructor(private readonly db: Database.Database) {
    this.stmtInsert = db.prepare(`
      INSERT INTO bids (id, user_id, amount, status, created_at)
      VALUES (@id, @userId, @amount, @status, @createdAt)
    `);

    this.stmtCountAccepted = db.prepare(`
      SELECT COUNT(*) AS total FROM bids WHERE status = 'accepted'
    `);
  }

  save(bid: Bid): void {
    this.stmtInsert.run({
      id: bid.id,
      userId: bid.userId,
      amount: bid.amount,
      status: bid.status,
      createdAt: bid.createdAt,
    });
  }

  countAccepted(): number {
    const row = this.stmtCountAccepted.get() as { total: number };
    return row.total;
  }
}
