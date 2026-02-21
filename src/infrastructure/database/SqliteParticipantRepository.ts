import Database from "better-sqlite3";
import { Participant } from "../../domain/entities/Participant";
import {
  IParticipantRepository,
  ParticipantWithStats,
} from "../../domain/repositories/IParticipantRepository";

export class SqliteParticipantRepository implements IParticipantRepository {
  private readonly stmtUpsert: Database.Statement;
  private readonly stmtDisconnect: Database.Statement;
  private readonly stmtFindAll: Database.Statement;
  private readonly stmtCount: Database.Statement;

  constructor(private readonly db: Database.Database) {
    this.stmtUpsert = db.prepare(`
      INSERT INTO participants (id, nickname, avatar_url, connected_at, is_active)
      VALUES (@id, @nickname, @avatarUrl, @connectedAt, 1)
      ON CONFLICT(id) DO UPDATE SET
        nickname        = excluded.nickname,
        connected_at    = excluded.connected_at,
        disconnected_at = NULL,
        is_active       = 1
    `);

    this.stmtDisconnect = db.prepare(`
      UPDATE participants
      SET is_active = 0, disconnected_at = @disconnectedAt
      WHERE id = @id
    `);

    this.stmtFindAll = db.prepare(`
      SELECT
        p.id, p.nickname, p.avatar_url AS avatarUrl,
        p.connected_at AS connectedAt,
        p.disconnected_at AS disconnectedAt,
        p.is_active AS isActive,
        COUNT(b.id) AS bidCount,
        MAX(b.created_at) AS lastBidAt
      FROM participants p
      LEFT JOIN bids b ON b.user_id = p.id AND b.status = 'accepted'
      GROUP BY p.id
      ORDER BY bidCount DESC
    `);

    this.stmtCount = db.prepare(`SELECT COUNT(*) AS total FROM participants`);
  }

  upsert(participant: Participant): void {
    this.stmtUpsert.run({
      id: participant.id,
      nickname: participant.nickname,
      avatarUrl: participant.avatarUrl,
      connectedAt: participant.connectedAt,
    });
  }

  disconnect(id: string): void {
    this.stmtDisconnect.run({ id, disconnectedAt: new Date().toISOString() });
  }

  findAll(): ParticipantWithStats[] {
    return this.stmtFindAll.all() as ParticipantWithStats[];
  }

  count(): number {
    const row = this.stmtCount.get() as { total: number };
    return row.total;
  }
}
