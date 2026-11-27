import { chmodSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { VALID_LANDMARK_IDS } from './validation.ts';

export interface StoredDbInquiry {
  id: string;
  name: string;
  email: string;
  message: string;
  deliveryMode: 'email-relayed' | 'webhook-relayed' | 'database-stored';
  createdAt: string;
}

export interface StoredDbProfile {
  clientId: string;
  mayaMeetings: number;
  lastHour: number;
  visitedBuildings: string[];
  updatedAt: string;
}

export interface LandmarkVisitStat {
  buildingId: string;
  visitCount: number;
  lastVisitedAt: string | null;
}

const MAX_INQUIRIES_PER_CLIENT = 50;

/** SQLite-backed repository for Open City inquiries, visitor progress, and landmark telemetry. */
export class OpenCityDatabase {
  private readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      const dir = dirname(dbPath);
      mkdirSync(dir, { recursive: true });
      try {
        chmodSync(dir, 0o700);
      } catch {
        // Ignore chmod limits on Windows filesystems
      }
    }
    this.db = new DatabaseSync(dbPath);
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
      try {
        chmodSync(dbPath, 0o600);
      } catch {
        // Ignore chmod limits on Windows filesystems
      }
    }
    this.db.exec('PRAGMA busy_timeout = 3000;');
    this.db.exec('PRAGMA secure_delete = ON;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA temp_store = MEMORY;');
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS inquiries (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        delivery_mode TEXT NOT NULL DEFAULT 'database-stored',
        ip_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_inquiries_client_created
        ON inquiries (client_id, created_at DESC);

      CREATE INDEX IF NOT EXISTS idx_inquiries_ip_created
        ON inquiries (ip_hash, created_at DESC);

      CREATE TABLE IF NOT EXISTS profiles (
        client_id TEXT PRIMARY KEY,
        maya_meetings INTEGER NOT NULL DEFAULT 0,
        last_hour REAL NOT NULL DEFAULT -1,
        visited_buildings TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS landmark_visits (
        building_id TEXT PRIMARY KEY,
        visit_count INTEGER NOT NULL DEFAULT 0,
        last_visited_at TEXT
      );
    `);

    const seedStmt = this.db.prepare(`
      INSERT INTO landmark_visits (building_id, visit_count, last_visited_at)
      VALUES (?, 0, NULL)
      ON CONFLICT(building_id) DO NOTHING
    `);
    for (const id of VALID_LANDMARK_IDS) {
      seedStmt.run(id);
    }
  }

  ping(): boolean {
    const row = this.db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
    return row?.ok === 1;
  }

  insertInquiry(entry: {
    id: string;
    clientId: string;
    name: string;
    email: string;
    message: string;
    deliveryMode: StoredDbInquiry['deliveryMode'];
    ipHash: string;
    createdAt: string;
  }): StoredDbInquiry {
    this.db
      .prepare(
        `INSERT INTO inquiries (id, client_id, name, email, message, delivery_mode, ip_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        entry.id,
        entry.clientId,
        entry.name,
        entry.email,
        entry.message,
        entry.deliveryMode,
        entry.ipHash,
        entry.createdAt,
      );

    // Keep stored inquiries bounded per visitor to prevent storage exhaustion
    this.db
      .prepare(
        `DELETE FROM inquiries
         WHERE client_id = ?
           AND id NOT IN (
             SELECT id FROM inquiries
             WHERE client_id = ?
             ORDER BY created_at DESC
             LIMIT ?
           )`,
      )
      .run(entry.clientId, entry.clientId, MAX_INQUIRIES_PER_CLIENT);

    return {
      id: entry.id,
      name: entry.name,
      email: entry.email,
      message: entry.message,
      deliveryMode: entry.deliveryMode,
      createdAt: entry.createdAt,
    };
  }

  listInquiriesByClient(clientId: string, limit = 20): StoredDbInquiry[] {
    const rows = this.db
      .prepare(
        `SELECT id, name, email, message, delivery_mode AS deliveryMode, created_at AS createdAt
         FROM inquiries
         WHERE client_id = ?
         ORDER BY created_at DESC
         LIMIT ?`,
      )
      .all(clientId, Math.max(1, Math.min(50, limit))) as unknown as StoredDbInquiry[];

    return rows;
  }

  deleteInquiryByOwner(id: string, clientId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM inquiries WHERE id = ? AND client_id = ?')
      .run(id, clientId);
    return Number(res.changes) > 0;
  }

  getProfile(clientId: string): StoredDbProfile {
    const row = this.db
      .prepare(
        `SELECT client_id AS clientId, maya_meetings AS mayaMeetings, last_hour AS lastHour,
                visited_buildings AS visitedJson, updated_at AS updatedAt
         FROM profiles
         WHERE client_id = ?`,
      )
      .get(clientId) as
      | {
          clientId: string;
          mayaMeetings: number;
          lastHour: number;
          visitedJson: string;
          updatedAt: string;
        }
      | undefined;

    if (!row) {
      return {
        clientId,
        mayaMeetings: 0,
        lastHour: -1,
        visitedBuildings: [],
        updatedAt: new Date().toISOString(),
      };
    }

    let visitedBuildings: string[] = [];
    try {
      const parsed = JSON.parse(row.visitedJson);
      if (Array.isArray(parsed)) {
        visitedBuildings = parsed.filter(
          (id): id is string => typeof id === 'string' && VALID_LANDMARK_IDS.has(id),
        );
      }
    } catch {
      visitedBuildings = [];
    }

    return {
      clientId: row.clientId,
      mayaMeetings: row.mayaMeetings,
      lastHour: row.lastHour,
      visitedBuildings,
      updatedAt: row.updatedAt,
    };
  }

  upsertProfile(
    clientId: string,
    patch: { mayaMeetings?: number; lastHour?: number; visitedBuildings?: string[] },
  ): StoredDbProfile {
    const prev = this.getProfile(clientId);
    const mergedVisits = patch.visitedBuildings
      ? Array.from(new Set([...prev.visitedBuildings, ...patch.visitedBuildings])).slice(0, 20)
      : prev.visitedBuildings;
    const nextMeetings =
      patch.mayaMeetings !== undefined
        ? Math.max(prev.mayaMeetings, patch.mayaMeetings)
        : prev.mayaMeetings;
    const nextLastHour = patch.lastHour !== undefined ? patch.lastHour : prev.lastHour;
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO profiles (client_id, maya_meetings, last_hour, visited_buildings, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(client_id) DO UPDATE SET
           maya_meetings = excluded.maya_meetings,
           last_hour = excluded.last_hour,
           visited_buildings = excluded.visited_buildings,
           updated_at = excluded.updated_at`,
      )
      .run(clientId, nextMeetings, nextLastHour, JSON.stringify(mergedVisits), now);

    return {
      clientId,
      mayaMeetings: nextMeetings,
      lastHour: nextLastHour,
      visitedBuildings: mergedVisits,
      updatedAt: now,
    };
  }

  recordLandmarkVisit(buildingId: string): LandmarkVisitStat | null {
    if (!VALID_LANDMARK_IDS.has(buildingId)) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO landmark_visits (building_id, visit_count, last_visited_at)
         VALUES (?, 1, ?)
         ON CONFLICT(building_id) DO UPDATE SET
           visit_count = landmark_visits.visit_count + 1,
           last_visited_at = excluded.last_visited_at`,
      )
      .run(buildingId, now);

    return this.db
      .prepare(
        `SELECT building_id AS buildingId, visit_count AS visitCount, last_visited_at AS lastVisitedAt
         FROM landmark_visits WHERE building_id = ?`,
      )
      .get(buildingId) as unknown as LandmarkVisitStat;
  }

  getLandmarkStats(): LandmarkVisitStat[] {
    return this.db
      .prepare(
        `SELECT building_id AS buildingId, visit_count AS visitCount, last_visited_at AS lastVisitedAt
         FROM landmark_visits
         ORDER BY visit_count DESC, building_id ASC`,
      )
      .all() as unknown as LandmarkVisitStat[];
  }

  close(): void {
    this.db.close();
  }
}
