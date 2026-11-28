import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, isAbsolute, normalize, relative, resolve } from 'node:path';
import type { OpenCityDatabase } from './db.ts';
import {
  isOutboundRelayConfigured,
  relayInquiryNotification,
  type InquiryDeliveryMode,
  type RelayInquiryPayload,
} from './relay.ts';
import {
  applySecurityHeaders,
  evaluateCorsAndCsrf,
  hashClientIp,
  parseAllowedOrigins,
  resolveClientSession,
  SlidingWindowRateLimiter,
} from './security.ts';
import {
  isValidLandmarkId,
  validateInquiryPayload,
  validateProfilePayload,
} from './validation.ts';

const MAX_JSON_BYTES = 16 * 1024;
const VISIT_DEDUPE_MS = 60 * 60 * 1000;
const recentVisitCounts = new Map<string, number>();
const STARTED_AT_MS = Date.now();
const HIDDEN_ROUTE_RE =
  /^\/(?:api\/)?(?:admin|wp-admin|wp-login|phpmyadmin|server|src|data|node_modules)(?:\/|$)/i;
const SENSITIVE_EXTS = new Set(['.map', '.sqlite', '.sqlite-wal', '.sqlite-shm', '.db', '.ts', '.tsx', '.env']);

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
};

export interface CreateAppOptions {
  db: OpenCityDatabase;
  sessionSecret: string;
  distDir?: string;
  allowedOrigins?: Set<string>;
  rateLimiter?: SlidingWindowRateLimiter;
  relayInquiry?: (payload: RelayInquiryPayload) => Promise<InquiryDeliveryMode>;
  inquiryLimitPer10Min?: number;
  globalApiLimitPerMin?: number;
}

class HttpPayloadError extends Error {
  readonly statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const ctype = req.headers['content-type'] ?? '';
  if (!ctype.toLowerCase().includes('application/json')) {
    throw new HttpPayloadError(415, 'Content-Type must be application/json.');
  }

  const contentLength = Number(req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BYTES) {
    throw new HttpPayloadError(413, 'Request body exceeds 16 KB limit.');
  }

  return new Promise((resolvePromise, rejectPromise) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (settled) {
        if (total > MAX_JSON_BYTES * 64) req.destroy();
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
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
          rejectPromise(new HttpPayloadError(400, 'Request body must not be empty.'));
          return;
        }
        resolvePromise(JSON.parse(raw));
      } catch {
        rejectPromise(new HttpPayloadError(400, 'Malformed JSON request body.'));
      }
    });

    req.on('error', () => {
      if (settled) return;
      settled = true;
      rejectPromise(new HttpPayloadError(400, 'Error reading request stream.'));
    });
  });
}

function sendJson(
  res: ServerResponse,
  req: IncomingMessage,
  status: number,
  payload: unknown,
): void {
  applySecurityHeaders(res, req, { isApi: true });
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function tryServeStatic(
  req: IncomingMessage,
  res: ServerResponse,
  distDir: string,
  rawPathname: string,
): boolean {
  if (!distDir || !existsSync(distDir)) return false;
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(rawPathname);
  } catch {
    applySecurityHeaders(res, req);
    res.statusCode = 400;
    res.end('Bad Request');
    return true;
  }

  if (decodedPath.includes('\0') || decodedPath.includes('\\')) {
    applySecurityHeaders(res, req);
    res.statusCode = 403;
    res.end('Forbidden');
    return true;
  }

  const segments = decodedPath.split('/').filter(Boolean);
  if (segments.some((seg) => seg === '..' || seg.startsWith('.'))) {
    applySecurityHeaders(res, req);
    res.statusCode = 404;
    res.end('Not Found');
    return true;
  }

  if (HIDDEN_ROUTE_RE.test(decodedPath)) {
    applySecurityHeaders(res, req);
    res.statusCode = 404;
    res.end('Not Found');
    return true;
  }

  const cleanRel = normalize(decodedPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
  const distRoot = resolve(distDir);
  const candidate = resolve(distRoot, cleanRel || 'index.html');
  const rel = relative(distRoot, candidate);
  if (rel.startsWith('..') || isAbsolute(rel)) {
    applySecurityHeaders(res, req);
    res.statusCode = 403;
    res.end('Forbidden');
    return true;
  }

  const extLower = extname(cleanRel).toLowerCase();
  if (SENSITIVE_EXTS.has(extLower)) {
    applySecurityHeaders(res, req);
    res.statusCode = 404;
    res.end('Not Found');
    return true;
  }

  let filePath = candidate;
  let isSpaFallback = false;
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    if (extLower) return false;
    filePath = resolve(distRoot, 'index.html');
    isSpaFallback = true;
    if (!existsSync(filePath)) return false;
  }

  const finalExt = extname(filePath).toLowerCase();
  const isHtml = finalExt === '.html' || isSpaFallback;
  applySecurityHeaders(res, req, { isHtml });
  res.statusCode = 200;
  res.setHeader('Content-Type', MIME_TYPES[finalExt] ?? 'application/octet-stream');
  if (filePath.includes(`${resolve(distRoot, 'assets')}`)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (isHtml) {
    res.setHeader('Cache-Control', 'no-cache');
  }

  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  res.end(readFileSync(filePath));
  return true;
}

export function createOpenCityApp(options: CreateAppOptions): Server {
  const {
    db,
    sessionSecret,
    distDir = '',
    allowedOrigins = parseAllowedOrigins(),
    rateLimiter = new SlidingWindowRateLimiter(),
    relayInquiry = relayInquiryNotification,
    inquiryLimitPer10Min = 5,
    globalApiLimitPerMin = 120,
  } = options;

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const pathname = url.pathname;
      const method = (req.method ?? 'GET').toUpperCase();

      if (HIDDEN_ROUTE_RE.test(pathname)) {
        applySecurityHeaders(res, req, { isApi: pathname.startsWith('/api/') });
        res.statusCode = 404;
        res.end(pathname.startsWith('/api/') ? JSON.stringify({ ok: false, error: 'Not found.' }) : 'Not Found');
        return;
      }

      if (!pathname.startsWith('/api/')) {
        if (tryServeStatic(req, res, distDir, pathname)) return;
        applySecurityHeaders(res, req);
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }

      const corsResult = evaluateCorsAndCsrf(req, res, allowedOrigins);
      if (!corsResult.ok) {
        sendJson(res, req, 403, { ok: false, error: 'Cross-origin request denied.' });
        return;
      }
      if (corsResult.preflightHandled) return;

      const ipHash = hashClientIp(req, sessionSecret);
      const globalLimit = rateLimiter.consume(`api:${ipHash}`, globalApiLimitPerMin, 60 * 1000);
      if (!globalLimit.allowed) {
        res.setHeader('Retry-After', String(globalLimit.retryAfterSec));
        sendJson(res, req, 429, {
          ok: false,
          error: `Rate limit exceeded. Try again in ${globalLimit.retryAfterSec}s.`,
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/health') {
        const dbHealthy = db.ping();
        sendJson(res, req, dbHealthy ? 200 : 503, {
          ok: dbHealthy,
          status: dbHealthy ? 'healthy' : 'degraded',
          database: 'sqlite-wal',
          emailRelayConfigured: isOutboundRelayConfigured(),
          uptimeSec: Math.floor((Date.now() - STARTED_AT_MS) / 1000),
          timestamp: new Date().toISOString(),
        });
        return;
      }

      const { clientId } = resolveClientSession(req, res, sessionSecret);

      if (method === 'GET' && pathname === '/api/inquiries') {
        const inquiries = db.listInquiriesByClient(clientId);
        sendJson(res, req, 200, {
          ok: true,
          inquiries,
          emailRelayConfigured: isOutboundRelayConfigured(),
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/inquiries') {
        const limit = rateLimiter.consume(
          `inquiry:${ipHash}`,
          inquiryLimitPer10Min,
          10 * 60 * 1000,
        );
        if (!limit.allowed) {
          res.setHeader('Retry-After', String(limit.retryAfterSec));
          sendJson(res, req, 429, {
            ok: false,
            error: `Too many inquiry submissions. Try again in ${limit.retryAfterSec}s.`,
          });
          return;
        }

        const body = await readJsonBody(req);
        const validation = validateInquiryPayload(body);
        if (!validation.ok) {
          sendJson(res, req, 400, { ok: false, error: validation.error, code: validation.code });
          return;
        }

        const id = `inq-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
        const createdAt = new Date().toISOString();
        const inquiry = db.insertInquiry({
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
          db.updateInquiryDelivery(id, deliveryMode);
          inquiry.deliveryMode = deliveryMode;
        }

        sendJson(res, req, 201, {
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
          sendJson(res, req, 429, { ok: false, error: 'Too many delete requests.' });
          return;
        }
        const deleted = db.deleteInquiryByOwner(deleteInquiryMatch[1], clientId);
        if (!deleted) {
          sendJson(res, req, 404, { ok: false, error: 'Inquiry not found for current visitor.' });
          return;
        }
        sendJson(res, req, 200, { ok: true, deletedId: deleteInquiryMatch[1] });
        return;
      }

      if (method === 'GET' && pathname === '/api/profile') {
        const profile = db.getProfile(clientId);
        sendJson(res, req, 200, { ok: true, profile });
        return;
      }

      if (method === 'PUT' && pathname === '/api/profile') {
        const writeLimit = rateLimiter.consume(`write:${ipHash}`, 90, 60 * 1000);
        if (!writeLimit.allowed) {
          res.setHeader('Retry-After', String(writeLimit.retryAfterSec));
          sendJson(res, req, 429, { ok: false, error: 'Too many profile updates.' });
          return;
        }

        const body = await readJsonBody(req);
        const validation = validateProfilePayload(body);
        if (!validation.ok) {
          sendJson(res, req, 400, { ok: false, error: validation.error });
          return;
        }

        const profile = db.upsertProfile(clientId, validation.data);
        sendJson(res, req, 200, { ok: true, profile });
        return;
      }

      if (method === 'GET' && pathname === '/api/stats/landmarks') {
        sendJson(res, req, 200, { ok: true, landmarks: db.getLandmarkStats() });
        return;
      }

      const visitMatch = pathname.match(/^\/api\/stats\/landmarks\/([a-z0-9-]+)\/visit$/);
      if (method === 'POST' && visitMatch) {
        const writeLimit = rateLimiter.consume(`visit:${ipHash}`, 90, 60 * 1000);
        if (!writeLimit.allowed) {
          res.setHeader('Retry-After', String(writeLimit.retryAfterSec));
          sendJson(res, req, 429, { ok: false, error: 'Rate limit exceeded.' });
          return;
        }

        const buildingId = visitMatch[1];
        if (!isValidLandmarkId(buildingId)) {
          sendJson(res, req, 400, { ok: false, error: 'Unknown landmark ID.' });
          return;
        }

        const dedupeKey = `${ipHash}:${buildingId}`;
        const lastCountedAt = recentVisitCounts.get(dedupeKey) ?? 0;
        const counted = Date.now() - lastCountedAt > VISIT_DEDUPE_MS;
        if (counted) {
          if (recentVisitCounts.size > 5000) recentVisitCounts.clear();
          recentVisitCounts.set(dedupeKey, Date.now());
        }
        const stat = counted
          ? db.recordLandmarkVisit(buildingId)
          : db.getLandmarkStats().find((s) => s.buildingId === buildingId) ?? null;
        const profile = db.upsertProfile(clientId, { visitedBuildings: [buildingId] });
        sendJson(res, req, 200, { ok: true, stat, counted, profile });
        return;
      }

      sendJson(res, req, 404, { ok: false, error: 'API endpoint not found.' });
    } catch (err) {
      if (err instanceof HttpPayloadError) {
        sendJson(res, req, err.statusCode, { ok: false, error: err.message });
        return;
      }
      console.error('[open-city] request failed', err);
      sendJson(res, req, 500, { ok: false, error: 'Internal server error.' });
    }
  });
}
