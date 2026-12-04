import { randomBytes } from 'node:crypto';
import { isOutboundRelayConfigured, relayInquiryNotification } from './relay.js';
import {
    applySecurityHeaders,
    evaluateCorsAndCsrf,
    hashClientIp,
    parseAllowedOrigins,
    readSignedProfileCookie,
    resolveClientSession,
    SlidingWindowRateLimiter,
    writeSignedProfileCookie,
} from './security.js';
import { isValidLandmarkId, validateInquiryPayload, validateProfilePayload } from './validation.js';

const MAX_JSON_BYTES = 16 * 1024;
const VISIT_DEDUPE_MS = 60 * 60 * 1000;
const recentVisitCounts = new Map();
const STARTED_AT_MS = Date.now();

export class HttpPayloadError extends Error {
    statusCode;
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
    }
}

export async function readJsonBody(req, options = {}) {
    const requireJsonContentType = options.requireJsonContentType ?? true;
    const ctype = req.headers?.['content-type'] ?? '';
    if (ctype) {
        if (!ctype.toLowerCase().includes('application/json')) {
            throw new HttpPayloadError(415, 'Content-Type must be application/json.');
        }
    }
    else if (requireJsonContentType) {
        throw new HttpPayloadError(415, 'Content-Type must be application/json.');
    }

    const contentLength = Number(req.headers?.['content-length']);
    if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BYTES) {
        throw new HttpPayloadError(413, 'Request body exceeds 16 KB limit.');
    }

    if (Buffer.isBuffer(req.body)) {
        if (req.body.length > MAX_JSON_BYTES) {
            throw new HttpPayloadError(413, 'Request body exceeds 16 KB limit.');
        }
        const trimmed = req.body.toString('utf8').trim();
        if (!trimmed)
            throw new HttpPayloadError(400, 'Request body must not be empty.');
        try {
            return JSON.parse(trimmed);
        }
        catch {
            throw new HttpPayloadError(400, 'Malformed JSON request body.');
        }
    }
    if (req.body !== undefined && req.body !== null && typeof req.body === 'object') {
        const serialized = JSON.stringify(req.body);
        if (Buffer.byteLength(serialized, 'utf8') > MAX_JSON_BYTES) {
            throw new HttpPayloadError(413, 'Request body exceeds 16 KB limit.');
        }
        return req.body;
    }
    if (req.body === null) {
        throw new HttpPayloadError(400, 'Request body must be a JSON object.');
    }
    if (typeof req.body === 'string') {
        if (Buffer.byteLength(req.body, 'utf8') > MAX_JSON_BYTES) {
            throw new HttpPayloadError(413, 'Request body exceeds 16 KB limit.');
        }
        const trimmed = req.body.trim();
        if (!trimmed)
            throw new HttpPayloadError(400, 'Request body must not be empty.');
        try {
            return JSON.parse(trimmed);
        }
        catch {
            throw new HttpPayloadError(400, 'Malformed JSON request body.');
        }
    }

    if (typeof req[Symbol.asyncIterator] === 'function' && typeof req.on !== 'function') {
        const chunks = [];
        let total = 0;
        for await (const chunk of req) {
            const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
            total += buf.length;
            if (total > MAX_JSON_BYTES) {
                throw new HttpPayloadError(413, 'Request body exceeds 16 KB limit.');
            }
            chunks.push(buf);
        }
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw)
            throw new HttpPayloadError(400, 'Request body must not be empty.');
        try {
            return JSON.parse(raw);
        }
        catch {
            throw new HttpPayloadError(400, 'Malformed JSON request body.');
        }
    }

    return new Promise((resolvePromise, rejectPromise) => {
        const chunks = [];
        let total = 0;
        let settled = false;
        req.on('data', (chunk) => {
            total += chunk.length;
            if (settled) {
                if (total > MAX_JSON_BYTES * 64)
                    req.destroy?.();
                return;
            }
            if (total > MAX_JSON_BYTES) {
                settled = true;
                chunks.length = 0;
                rejectPromise(new HttpPayloadError(413, 'Request body exceeds 16 KB limit.'));
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            if (settled)
                return;
            settled = true;
            try {
                const raw = Buffer.concat(chunks).toString('utf8').trim();
                if (!raw) {
                    rejectPromise(new HttpPayloadError(400, 'Request body must not be empty.'));
                    return;
                }
                resolvePromise(JSON.parse(raw));
            }
            catch {
                rejectPromise(new HttpPayloadError(400, 'Malformed JSON request body.'));
            }
        });
        req.on('error', () => {
            if (settled)
                return;
            settled = true;
            rejectPromise(new HttpPayloadError(400, 'Error reading request stream.'));
        });
    });
}

export function sendApiJson(res, req, status, payload) {
    applySecurityHeaders(res, req, { isApi: true });
    if (typeof res.status === 'function' && typeof res.json === 'function') {
        res.status(status).json(payload);
        return;
    }
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(payload));
}

function mergeProfileCookieBackup(req, stored, clientId, secret) {
    const cookieBackup = readSignedProfileCookie(req, clientId, secret);
    if (!cookieBackup)
        return stored;
    const mergedVisits = Array.from(new Set([...stored.visitedBuildings, ...cookieBackup.visitedBuildings])).slice(0, 20);
    const mergedMeetings = Math.max(stored.mayaMeetings, cookieBackup.mayaMeetings);
    const mergedHour = stored.lastHour >= 0 ? stored.lastHour : cookieBackup.lastHour;
    return {
        clientId,
        mayaMeetings: mergedMeetings,
        lastHour: mergedHour,
        visitedBuildings: mergedVisits,
        updatedAt: stored.updatedAt,
    };
}

export async function handleApiRoute(req, res, context) {
    const {
        db,
        sessionSecret,
        allowedOrigins = parseAllowedOrigins(),
        rateLimiter = new SlidingWindowRateLimiter(),
        relayInquiry = relayInquiryNotification,
        inquiryLimitPer10Min = 5,
        globalApiLimitPerMin = 120,
        pathnameOverride,
        requireJsonContentType = true,
        persistProfileCookie = false,
    } = context;

    try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const pathname = pathnameOverride ?? url.pathname;
        const method = (req.method ?? 'GET').toUpperCase();

        const corsResult = evaluateCorsAndCsrf(req, res, allowedOrigins);
        if (!corsResult.ok) {
            sendApiJson(res, req, 403, { ok: false, error: 'Cross-origin request denied.', code: 'CORS_DENIED' });
            return;
        }
        if (corsResult.preflightHandled)
            return;

        const ipHash = hashClientIp(req, sessionSecret);
        const globalLimit = rateLimiter.consume(`api:${ipHash}`, globalApiLimitPerMin, 60 * 1000);
        if (!globalLimit.allowed) {
            res.setHeader('Retry-After', String(globalLimit.retryAfterSec));
            sendApiJson(res, req, 429, {
                ok: false,
                error: `Rate limit exceeded. Try again in ${globalLimit.retryAfterSec}s.`,
                code: 'RATE_LIMITED',
            });
            return;
        }

        if (method === 'GET' && pathname === '/api/health') {
            const dbHealthy = await db.ping();
            sendApiJson(res, req, dbHealthy ? 200 : 503, {
                ok: dbHealthy,
                status: dbHealthy ? 'healthy' : 'degraded',
                database: db.databaseLabel ?? 'sqlite-wal',
                emailRelayConfigured: isOutboundRelayConfigured(),
                uptimeSec: Math.floor((Date.now() - STARTED_AT_MS) / 1000),
                timestamp: new Date().toISOString(),
            });
            return;
        }

        const { clientId } = resolveClientSession(req, res, sessionSecret);

        if (method === 'GET' && pathname === '/api/inquiries') {
            const inquiries = await db.listInquiriesByClient(clientId);
            sendApiJson(res, req, 200, {
                ok: true,
                inquiries,
                emailRelayConfigured: isOutboundRelayConfigured(),
            });
            return;
        }

        if (method === 'POST' && pathname === '/api/inquiries') {
            const limit = rateLimiter.consume(`inquiry:${ipHash}`, inquiryLimitPer10Min, 10 * 60 * 1000);
            if (!limit.allowed) {
                res.setHeader('Retry-After', String(limit.retryAfterSec));
                sendApiJson(res, req, 429, {
                    ok: false,
                    error: `Too many inquiry submissions. Try again in ${limit.retryAfterSec}s.`,
                    code: 'INQUIRY_RATE_LIMITED',
                });
                return;
            }
            const body = await readJsonBody(req, { requireJsonContentType });
            const validation = validateInquiryPayload(body);
            if (!validation.ok) {
                sendApiJson(res, req, 400, { ok: false, error: validation.error, code: validation.code });
                return;
            }
            const id = `inq-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
            const createdAt = new Date().toISOString();
            const inquiry = await db.insertInquiry({
                id,
                clientId,
                name: validation.name,
                email: validation.email,
                message: validation.message,
                deliveryMode: 'database-stored',
                ipHash,
                createdAt,
            });
            const deliveryMode = await relayInquiry({
                id,
                name: validation.name,
                email: validation.email,
                message: validation.message,
                createdAt,
            });
            if (deliveryMode !== 'database-stored') {
                await db.updateInquiryDelivery(id, deliveryMode, clientId);
                inquiry.deliveryMode = deliveryMode;
            }
            sendApiJson(res, req, 201, {
                ok: true,
                inquiry,
                emailRelayConfigured: isOutboundRelayConfigured(),
            });
            return;
        }

        const deleteInquiryMatch = pathname.match(/^\/api\/inquiries\/([a-zA-Z0-9_-]{4,64})$/);
        if (method === 'DELETE' && deleteInquiryMatch) {
            const delLimit = rateLimiter.consume(`delete:${ipHash}`, 20, 10 * 60 * 1000);
            if (!delLimit.allowed) {
                res.setHeader('Retry-After', String(delLimit.retryAfterSec));
                sendApiJson(res, req, 429, { ok: false, error: 'Too many delete requests.', code: 'DELETE_RATE_LIMITED' });
                return;
            }
            const deleted = await db.deleteInquiryByOwner(deleteInquiryMatch[1], clientId);
            if (!deleted) {
                sendApiJson(res, req, 404, { ok: false, error: 'Inquiry not found for current visitor.', code: 'INQUIRY_NOT_FOUND' });
                return;
            }
            sendApiJson(res, req, 200, { ok: true, deletedId: deleteInquiryMatch[1] });
            return;
        }

        if (method === 'GET' && pathname === '/api/profile') {
            let profile = await db.getProfile(clientId);
            if (persistProfileCookie) {
                const merged = mergeProfileCookieBackup(req, profile, clientId, sessionSecret);
                if (merged.mayaMeetings > profile.mayaMeetings || merged.visitedBuildings.length > profile.visitedBuildings.length) {
                    profile = await db.upsertProfile(clientId, merged);
                }
            }
            sendApiJson(res, req, 200, { ok: true, profile });
            return;
        }

        if (method === 'PUT' && pathname === '/api/profile') {
            const writeLimit = rateLimiter.consume(`write:${ipHash}`, 90, 60 * 1000);
            if (!writeLimit.allowed) {
                res.setHeader('Retry-After', String(writeLimit.retryAfterSec));
                sendApiJson(res, req, 429, { ok: false, error: 'Too many profile updates.', code: 'PROFILE_RATE_LIMITED' });
                return;
            }
            const body = await readJsonBody(req, { requireJsonContentType });
            const validation = validateProfilePayload(body);
            if (!validation.ok) {
                sendApiJson(res, req, 400, { ok: false, error: validation.error, code: 'INVALID_PROFILE' });
                return;
            }
            let profile = await db.upsertProfile(clientId, validation.data);
            if (persistProfileCookie) {
                const merged = mergeProfileCookieBackup(req, profile, clientId, sessionSecret);
                if (merged.mayaMeetings > profile.mayaMeetings || merged.visitedBuildings.length > profile.visitedBuildings.length) {
                    profile = await db.upsertProfile(clientId, merged);
                }
                writeSignedProfileCookie(req, res, profile, sessionSecret);
            }
            sendApiJson(res, req, 200, { ok: true, profile });
            return;
        }

        if (method === 'GET' && pathname === '/api/stats/landmarks') {
            const landmarks = await db.getLandmarkStats();
            sendApiJson(res, req, 200, { ok: true, landmarks });
            return;
        }

        const visitMatch = pathname.match(/^\/api\/stats\/landmarks\/([a-z0-9-]+)\/visit$/);
        const isLegacyVisitPost = method === 'POST' && pathname === '/api/stats/landmarks';
        if ((method === 'POST' && visitMatch) || isLegacyVisitPost) {
            const writeLimit = rateLimiter.consume(`visit:${ipHash}`, 90, 60 * 1000);
            if (!writeLimit.allowed) {
                res.setHeader('Retry-After', String(writeLimit.retryAfterSec));
                sendApiJson(res, req, 429, { ok: false, error: 'Rate limit exceeded.', code: 'VISIT_RATE_LIMITED' });
                return;
            }
            let buildingId = visitMatch ? visitMatch[1] : '';
            if (isLegacyVisitPost) {
                const body = await readJsonBody(req, { requireJsonContentType });
                buildingId = body && typeof body === 'object' && typeof body.buildingId === 'string' ? body.buildingId : '';
            }
            if (!isValidLandmarkId(buildingId)) {
                sendApiJson(res, req, 400, { ok: false, error: 'Unknown landmark ID.', code: 'INVALID_LANDMARK' });
                return;
            }
            const nowMs = Date.now();
            const dedupeKey = `${ipHash}:${buildingId}`;
            const lastCountedAt = recentVisitCounts.get(dedupeKey) ?? 0;
            const counted = nowMs - lastCountedAt > VISIT_DEDUPE_MS;
            if (counted) {
                if (recentVisitCounts.size > 4000) {
                    for (const [k, ts] of recentVisitCounts) {
                        if (nowMs - ts > VISIT_DEDUPE_MS)
                            recentVisitCounts.delete(k);
                    }
                    if (recentVisitCounts.size > 5000)
                        recentVisitCounts.clear();
                }
                recentVisitCounts.set(dedupeKey, nowMs);
            }
            const stat = counted
                ? await db.recordLandmarkVisit(buildingId)
                : (await db.getLandmarkStats()).find((s) => s.buildingId === buildingId) ?? null;
            const profile = await db.upsertProfile(clientId, { visitedBuildings: [buildingId] });
            if (persistProfileCookie) {
                writeSignedProfileCookie(req, res, profile, sessionSecret);
            }
            sendApiJson(res, req, 200, { ok: true, stat, counted, profile });
            return;
        }

        sendApiJson(res, req, 404, { ok: false, error: 'API endpoint not found.', code: 'NOT_FOUND' });
    }
    catch (err) {
        if (err instanceof HttpPayloadError) {
            sendApiJson(res, req, err.statusCode, { ok: false, error: err.message, code: 'INVALID_PAYLOAD' });
            return;
        }
        console.error('[freecity] request failed', err);
        sendApiJson(res, req, 500, { ok: false, error: 'Internal server error.', code: 'INTERNAL_ERROR' });
    }
}
