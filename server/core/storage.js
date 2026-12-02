import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { VALID_LANDMARK_IDS } from './validation.js';
import { resolveRuntimeDataDir } from './security.js';

const MAX_INQUIRIES_PER_CLIENT = 50;
const require = createRequire(import.meta.url);

function loadDatabaseSyncClass() {
    try {
        const mod = require('node:sqlite');
        return mod?.DatabaseSync ?? null;
    }
    catch {
        return null;
    }
}

export class OpenCityDatabase {
    db;
    databaseLabel;
    constructor(dbPath, databaseLabel) {
        const DatabaseSync = loadDatabaseSyncClass();
        if (!DatabaseSync) {
            throw new Error('node:sqlite DatabaseSync is unavailable in this Node runtime.');
        }
        if (dbPath !== ':memory:') {
            const dir = dirname(dbPath);
            mkdirSync(dir, { recursive: true });
            try {
                chmodSync(dir, 0o700);
            }
            catch {
            }
        }
        this.db = new DatabaseSync(dbPath);
        this.databaseLabel = databaseLabel ?? (process.env.VERCEL === '1' ? 'sqlite-tmp' : 'sqlite-wal');
        if (dbPath !== ':memory:') {
            this.db.exec('PRAGMA journal_mode = WAL;');
            try {
                chmodSync(dbPath, 0o600);
            }
            catch {
            }
        }
        this.db.exec('PRAGMA busy_timeout = 3000;');
        this.db.exec('PRAGMA secure_delete = ON;');
        this.db.exec('PRAGMA foreign_keys = ON;');
        this.db.exec('PRAGMA temp_store = MEMORY;');
        this.migrate();
    }
    migrate() {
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
    ping() {
        const row = this.db.prepare('SELECT 1 AS ok').get();
        return row?.ok === 1;
    }
    updateInquiryDelivery(id, mode) {
        this.db.prepare('UPDATE inquiries SET delivery_mode = ? WHERE id = ?').run(mode, id);
    }
    insertInquiry(entry) {
        this.db
            .prepare(`INSERT INTO inquiries (id, client_id, name, email, message, delivery_mode, ip_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .run(entry.id, entry.clientId, entry.name, entry.email, entry.message, entry.deliveryMode, entry.ipHash, entry.createdAt);
        this.db
            .prepare(`DELETE FROM inquiries
         WHERE client_id = ?
           AND id NOT IN (
             SELECT id FROM inquiries
             WHERE client_id = ?
             ORDER BY created_at DESC
             LIMIT ?
           )`)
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
    listInquiriesByClient(clientId, limit = 20) {
        const rows = this.db
            .prepare(`SELECT id, name, email, message, delivery_mode AS deliveryMode, created_at AS createdAt
         FROM inquiries
         WHERE client_id = ?
         ORDER BY created_at DESC
         LIMIT ?`)
            .all(clientId, Math.max(1, Math.min(50, limit)));
        return rows;
    }
    deleteInquiryByOwner(id, clientId) {
        const res = this.db
            .prepare('DELETE FROM inquiries WHERE id = ? AND client_id = ?')
            .run(id, clientId);
        return Number(res.changes) > 0;
    }
    getProfile(clientId) {
        const row = this.db
            .prepare(`SELECT client_id AS clientId, maya_meetings AS mayaMeetings, last_hour AS lastHour,
                visited_buildings AS visitedJson, updated_at AS updatedAt
         FROM profiles
         WHERE client_id = ?`)
            .get(clientId);
        if (!row) {
            return {
                clientId,
                mayaMeetings: 0,
                lastHour: -1,
                visitedBuildings: [],
                updatedAt: new Date().toISOString(),
            };
        }
        let visitedBuildings = [];
        try {
            const parsed = JSON.parse(row.visitedJson);
            if (Array.isArray(parsed)) {
                visitedBuildings = parsed.filter((id) => typeof id === 'string' && VALID_LANDMARK_IDS.has(id));
            }
        }
        catch {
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
    upsertProfile(clientId, patch) {
        const prev = this.getProfile(clientId);
        const mergedVisits = patch.visitedBuildings
            ? Array.from(new Set([...prev.visitedBuildings, ...patch.visitedBuildings])).slice(0, 20)
            : prev.visitedBuildings;
        const nextMeetings = patch.mayaMeetings !== undefined
            ? Math.max(prev.mayaMeetings, patch.mayaMeetings)
            : prev.mayaMeetings;
        const nextLastHour = patch.lastHour !== undefined ? patch.lastHour : prev.lastHour;
        const now = new Date().toISOString();
        this.db
            .prepare(`INSERT INTO profiles (client_id, maya_meetings, last_hour, visited_buildings, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(client_id) DO UPDATE SET
           maya_meetings = excluded.maya_meetings,
           last_hour = excluded.last_hour,
           visited_buildings = excluded.visited_buildings,
           updated_at = excluded.updated_at`)
            .run(clientId, nextMeetings, nextLastHour, JSON.stringify(mergedVisits), now);
        return {
            clientId,
            mayaMeetings: nextMeetings,
            lastHour: nextLastHour,
            visitedBuildings: mergedVisits,
            updatedAt: now,
        };
    }
    recordLandmarkVisit(buildingId) {
        if (!VALID_LANDMARK_IDS.has(buildingId))
            return null;
        const now = new Date().toISOString();
        this.db
            .prepare(`INSERT INTO landmark_visits (building_id, visit_count, last_visited_at)
         VALUES (?, 1, ?)
         ON CONFLICT(building_id) DO UPDATE SET
           visit_count = landmark_visits.visit_count + 1,
           last_visited_at = excluded.last_visited_at`)
            .run(buildingId, now);
        return this.db
            .prepare(`SELECT building_id AS buildingId, visit_count AS visitCount, last_visited_at AS lastVisitedAt
         FROM landmark_visits WHERE building_id = ?`)
            .get(buildingId);
    }
    getLandmarkStats() {
        return this.db
            .prepare(`SELECT building_id AS buildingId, visit_count AS visitCount, last_visited_at AS lastVisitedAt
         FROM landmark_visits
         ORDER BY visit_count DESC, building_id ASC`)
            .all();
    }
    close() {
        this.db.close();
    }
}

export class UpstashKvStore {
    url;
    token;
    databaseLabel = 'vercel-kv';
    constructor(url, token) {
        this.url = url.replace(/\/+$/, '');
        this.token = token;
    }
    async cmd(parts) {
        const res = await fetch(this.url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${this.token}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(parts),
            signal: AbortSignal.timeout(4000),
        });
        if (!res.ok)
            throw new Error(`KV command failed (${res.status})`);
        const data = await res.json();
        if (data.error)
            throw new Error(String(data.error));
        return data.result;
    }
    async ping() {
        try {
            const res = await this.cmd(['PING']);
            return res === 'PONG' || res === 'OK';
        }
        catch {
            return false;
        }
    }
    async updateInquiryDelivery(id, mode, clientId) {
        if (!clientId)
            return;
        const list = await this.listInquiriesByClient(clientId, MAX_INQUIRIES_PER_CLIENT);
        const updated = list.map((item) => (item.id === id ? { ...item, deliveryMode: mode } : item));
        await this.cmd(['SET', `oc:inq:${clientId}`, JSON.stringify(updated)]);
    }
    async insertInquiry(entry) {
        const record = {
            id: entry.id,
            name: entry.name,
            email: entry.email,
            message: entry.message,
            deliveryMode: entry.deliveryMode,
            createdAt: entry.createdAt,
        };
        const existing = await this.listInquiriesByClient(entry.clientId, MAX_INQUIRIES_PER_CLIENT);
        const next = [record, ...existing].slice(0, MAX_INQUIRIES_PER_CLIENT);
        await this.cmd(['SET', `oc:inq:${entry.clientId}`, JSON.stringify(next)]);
        return record;
    }
    async listInquiriesByClient(clientId, limit = 20) {
        const raw = await this.cmd(['GET', `oc:inq:${clientId}`]);
        if (!raw)
            return [];
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed.slice(0, Math.max(1, Math.min(50, limit))) : [];
        }
        catch {
            return [];
        }
    }
    async deleteInquiryByOwner(id, clientId) {
        const existing = await this.listInquiriesByClient(clientId, MAX_INQUIRIES_PER_CLIENT);
        const next = existing.filter((i) => i.id !== id);
        if (next.length === existing.length)
            return false;
        await this.cmd(['SET', `oc:inq:${clientId}`, JSON.stringify(next)]);
        return true;
    }
    async getProfile(clientId) {
        const raw = await this.cmd(['GET', `oc:prof:${clientId}`]);
        if (!raw) {
            return {
                clientId,
                mayaMeetings: 0,
                lastHour: -1,
                visitedBuildings: [],
                updatedAt: new Date().toISOString(),
            };
        }
        try {
            const parsed = JSON.parse(raw);
            return {
                clientId,
                mayaMeetings: typeof parsed.mayaMeetings === 'number' ? parsed.mayaMeetings : 0,
                lastHour: typeof parsed.lastHour === 'number' ? parsed.lastHour : -1,
                visitedBuildings: Array.isArray(parsed.visitedBuildings)
                    ? parsed.visitedBuildings.filter((id) => typeof id === 'string' && VALID_LANDMARK_IDS.has(id))
                    : [],
                updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
            };
        }
        catch {
            return {
                clientId,
                mayaMeetings: 0,
                lastHour: -1,
                visitedBuildings: [],
                updatedAt: new Date().toISOString(),
            };
        }
    }
    async upsertProfile(clientId, patch) {
        const prev = await this.getProfile(clientId);
        const mergedVisits = patch.visitedBuildings
            ? Array.from(new Set([...prev.visitedBuildings, ...patch.visitedBuildings])).slice(0, 20)
            : prev.visitedBuildings;
        const nextMeetings = patch.mayaMeetings !== undefined
            ? Math.max(prev.mayaMeetings, patch.mayaMeetings)
            : prev.mayaMeetings;
        const nextLastHour = patch.lastHour !== undefined ? patch.lastHour : prev.lastHour;
        const updated = {
            clientId,
            mayaMeetings: nextMeetings,
            lastHour: nextLastHour,
            visitedBuildings: mergedVisits,
            updatedAt: new Date().toISOString(),
        };
        await this.cmd(['SET', `oc:prof:${clientId}`, JSON.stringify(updated)]);
        return updated;
    }
    async recordLandmarkVisit(buildingId) {
        if (!VALID_LANDMARK_IDS.has(buildingId))
            return null;
        const count = Number(await this.cmd(['HINCRBY', 'oc:landmark:counts', buildingId, '1']));
        const now = new Date().toISOString();
        await this.cmd(['HSET', 'oc:landmark:ts', buildingId, now]);
        return { buildingId, visitCount: count, lastVisitedAt: now };
    }
    async getLandmarkStats() {
        const counts = (await this.cmd(['HGETALL', 'oc:landmark:counts'])) ?? [];
        const tsList = (await this.cmd(['HGETALL', 'oc:landmark:ts'])) ?? [];
        const countMap = new Map();
        const tsMap = new Map();
        for (let i = 0; i < counts.length; i += 2)
            countMap.set(counts[i], Number(counts[i + 1]) || 0);
        for (let i = 0; i < tsList.length; i += 2)
            tsMap.set(tsList[i], tsList[i + 1] ?? null);
        return Array.from(VALID_LANDMARK_IDS)
            .map((buildingId) => ({
            buildingId,
            visitCount: countMap.get(buildingId) ?? 0,
            lastVisitedAt: tsMap.get(buildingId) ?? null,
        }))
            .sort((a, b) => (b.visitCount - a.visitCount) || a.buildingId.localeCompare(b.buildingId));
    }
    close() {
    }
}

export class JsonFileStore {
    filePath;
    databaseLabel = 'json-file';
    constructor(filePath) {
        this.filePath = filePath;
        mkdirSync(dirname(filePath), { recursive: true });
    }
    readAll() {
        try {
            if (existsSync(this.filePath)) {
                return JSON.parse(readFileSync(this.filePath, 'utf8'));
            }
        }
        catch {
        }
        return { inquiries: {}, profiles: {}, landmarks: {} };
    }
    writeAll(data) {
        writeFileSync(this.filePath, JSON.stringify(data), { mode: 0o600 });
    }
    ping() {
        return true;
    }
    updateInquiryDelivery(id, mode, clientId) {
        if (!clientId)
            return;
        const data = this.readAll();
        const list = data.inquiries[clientId] ?? [];
        data.inquiries[clientId] = list.map((i) => (i.id === id ? { ...i, deliveryMode: mode } : i));
        this.writeAll(data);
    }
    insertInquiry(entry) {
        const data = this.readAll();
        const list = data.inquiries[entry.clientId] ?? [];
        const record = {
            id: entry.id,
            name: entry.name,
            email: entry.email,
            message: entry.message,
            deliveryMode: entry.deliveryMode,
            createdAt: entry.createdAt,
        };
        data.inquiries[entry.clientId] = [record, ...list].slice(0, MAX_INQUIRIES_PER_CLIENT);
        this.writeAll(data);
        return record;
    }
    listInquiriesByClient(clientId, limit = 20) {
        const data = this.readAll();
        return (data.inquiries[clientId] ?? []).slice(0, Math.max(1, Math.min(50, limit)));
    }
    deleteInquiryByOwner(id, clientId) {
        const data = this.readAll();
        const prev = data.inquiries[clientId] ?? [];
        const next = prev.filter((i) => i.id !== id);
        if (next.length === prev.length)
            return false;
        data.inquiries[clientId] = next;
        this.writeAll(data);
        return true;
    }
    getProfile(clientId) {
        const data = this.readAll();
        return data.profiles[clientId] ?? {
            clientId,
            mayaMeetings: 0,
            lastHour: -1,
            visitedBuildings: [],
            updatedAt: new Date().toISOString(),
        };
    }
    upsertProfile(clientId, patch) {
        const data = this.readAll();
        const prev = data.profiles[clientId] ?? {
            clientId,
            mayaMeetings: 0,
            lastHour: -1,
            visitedBuildings: [],
            updatedAt: new Date().toISOString(),
        };
        const mergedVisits = patch.visitedBuildings
            ? Array.from(new Set([...prev.visitedBuildings, ...patch.visitedBuildings])).slice(0, 20)
            : prev.visitedBuildings;
        const next = {
            clientId,
            mayaMeetings: patch.mayaMeetings !== undefined ? Math.max(prev.mayaMeetings, patch.mayaMeetings) : prev.mayaMeetings,
            lastHour: patch.lastHour !== undefined ? patch.lastHour : prev.lastHour,
            visitedBuildings: mergedVisits,
            updatedAt: new Date().toISOString(),
        };
        data.profiles[clientId] = next;
        this.writeAll(data);
        return next;
    }
    recordLandmarkVisit(buildingId) {
        if (!VALID_LANDMARK_IDS.has(buildingId))
            return null;
        const data = this.readAll();
        const prev = data.landmarks[buildingId] ?? { buildingId, visitCount: 0, lastVisitedAt: null };
        const next = { buildingId, visitCount: prev.visitCount + 1, lastVisitedAt: new Date().toISOString() };
        data.landmarks[buildingId] = next;
        this.writeAll(data);
        return next;
    }
    getLandmarkStats() {
        const data = this.readAll();
        return Array.from(VALID_LANDMARK_IDS)
            .map((id) => data.landmarks[id] ?? { buildingId: id, visitCount: 0, lastVisitedAt: null })
            .sort((a, b) => (b.visitCount - a.visitCount) || a.buildingId.localeCompare(b.buildingId));
    }
    close() {
    }
}

let cachedServerlessStore = null;
export async function getSharedServerlessStore() {
    if (cachedServerlessStore)
        return cachedServerlessStore;
    const kvUrl = process.env.KV_REST_API_URL?.trim() || process.env.UPSTASH_REDIS_REST_URL?.trim();
    const kvToken = process.env.KV_REST_API_TOKEN?.trim() || process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (kvUrl && kvToken) {
        cachedServerlessStore = new UpstashKvStore(kvUrl, kvToken);
        return cachedServerlessStore;
    }
    const dir = resolveRuntimeDataDir();
    const dbPath = process.env.OPENCITY_DB_PATH?.trim() || resolve(dir, 'opencity.sqlite');
    try {
        if (loadDatabaseSyncClass()) {
            cachedServerlessStore = new OpenCityDatabase(dbPath);
            return cachedServerlessStore;
        }
    }
    catch {
    }
    cachedServerlessStore = new JsonFileStore(resolve(dir, 'opencity-store.json'));
    return cachedServerlessStore;
}

export function resetSharedServerlessStoreForTests() {
    if (cachedServerlessStore) {
        cachedServerlessStore.close();
        cachedServerlessStore = null;
    }
}
