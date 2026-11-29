import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const COOKIE_NAME = 'oc_cid';
const UUID_V4_OR_TOKEN_RE = /^[a-zA-Z0-9_-]{16,64}$/;

/** Resolve runtime state directory outside the workspace so DB/secrets are never zipped or committed. */
export function resolveRuntimeDataDir(): string {
  const override = process.env.OPENCITY_DATA_DIR?.trim();
  if (override) return resolve(override);
  try {
    const home = homedir();
    if (home) return resolve(home, '.open-city-3d', 'data');
  } catch {
  }
  return resolve(tmpdir(), 'open-city-3d-data');
}

export function rotateSessionSecret(secretFilePath: string): string {
  const dir = dirname(secretFilePath);
  mkdirSync(dir, { recursive: true });
  try {
    chmodSync(dir, 0o700);
  } catch {
  }
  const generated = randomBytes(32).toString('hex');
  writeFileSync(secretFilePath, generated, { mode: 0o600 });
  return generated;
}

export function loadOrCreateSessionSecret(secretFilePath: string): string {
  const fromEnv = process.env.OPENCITY_SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('OPENCITY_SESSION_SECRET (16+ chars) is required when NODE_ENV=production.');
  }

  try {
    if (existsSync(secretFilePath)) {
      const existing = readFileSync(secretFilePath, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    return rotateSessionSecret(secretFilePath);
  } catch (err) {
    console.error('[open-city] could not persist session secret; sessions reset on restart', err);
    return randomBytes(32).toString('hex');
  }
}

export function parseAllowedOrigins(rawEnv = process.env.OPENCITY_CORS_ORIGIN): Set<string> {
  const set = new Set<string>();
  if (!rawEnv) return set;
  for (const part of rawEnv.split(',')) {
    const trimmed = part.trim();
    if (!trimmed || trimmed === '*') continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        set.add(parsed.origin);
      }
    } catch {
    }
  }
  return set;
}

export function evaluateCorsAndCsrf(
  req: IncomingMessage,
  res: ServerResponse,
  allowedOrigins: Set<string>,
): { ok: boolean; preflightHandled: boolean } {
  const originHeader = req.headers.origin;
  const host = req.headers.host;
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  const expectedSameOrigin = host ? `${proto}://${host}` : null;
  const method = (req.method ?? 'GET').toUpperCase();

  if (originHeader) {
    const isSameOrigin = expectedSameOrigin !== null && originHeader === expectedSameOrigin;
    const isExplicitCors = allowedOrigins.has(originHeader);
    if (!isSameOrigin && !isExplicitCors) {
      return { ok: false, preflightHandled: false };
    }
    if (isExplicitCors) {
      res.setHeader('Access-Control-Allow-Origin', originHeader);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    }
    if (method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '600');
      applySecurityHeaders(res, req, { isApi: true });
      res.statusCode = 204;
      res.end();
      return { ok: true, preflightHandled: true };
    }
    return { ok: true, preflightHandled: false };
  }

  if (method === 'OPTIONS') {
    applySecurityHeaders(res, req, { isApi: true });
    res.statusCode = 204;
    res.end();
    return { ok: true, preflightHandled: true };
  }

  const secFetchSite = req.headers['sec-fetch-site'];
  if (
    secFetchSite === 'cross-site' &&
    (method === 'POST' || method === 'PUT' || method === 'DELETE')
  ) {
    return { ok: false, preflightHandled: false };
  }

  return { ok: true, preflightHandled: false };
}

function signClientId(clientId: string, secret: string): string {
  return createHmac('sha256', secret).update(clientId).digest('base64url');
}

function parseCookies(headerValue: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headerValue) return out;
  for (const part of headerValue.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      continue;
    }
  }
  return out;
}

export function resolveClientSession(
  req: IncomingMessage,
  res: ServerResponse,
  secret: string,
): { clientId: string; isNew: boolean } {
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[COOKIE_NAME];
  if (raw) {
    const dot = raw.indexOf('.');
    if (dot > 0) {
      const cid = raw.slice(0, dot);
      const sig = raw.slice(dot + 1);
      if (UUID_V4_OR_TOKEN_RE.test(cid)) {
        const expectedSig = signClientId(cid, secret);
        const a = Buffer.from(sig);
        const b = Buffer.from(expectedSig);
        if (a.length === b.length && timingSafeEqual(a, b)) {
          return { clientId: cid, isNew: false };
        }
      }
    }
  }

  const clientId = randomBytes(16).toString('hex');
  const token = `${clientId}.${signClientId(clientId, secret)}`;
  const isHttps = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=2592000',
  ];
  if (isHttps) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
  return { clientId, isNew: true };
}

export function hashClientIp(req: IncomingMessage, secret: string): string {
  const trustProxy = process.env.OPENCITY_TRUST_PROXY === '1';
  const forwarded = req.headers['x-forwarded-for'];
  const firstHop =
    trustProxy && typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined;
  const ip = firstHop || req.socket?.remoteAddress || 'unknown';
  return createHmac('sha256', secret).update(ip).digest('hex').slice(0, 32);
}

const HTTP_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "media-src 'self' blob: data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:",
  "frame-ancestors 'none'",
].join('; ');

export function applySecurityHeaders(
  res: ServerResponse,
  req?: IncomingMessage,
  options: { isHtml?: boolean; isApi?: boolean } = {},
): void {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  if (req?.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (options.isHtml) {
    res.setHeader('Content-Security-Policy', HTTP_CSP);
  }
  if (options.isApi) {
    res.setHeader('Cache-Control', 'no-store');
  }
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();

  consume(
    key: string,
    maxRequests: number,
    windowMs: number,
    nowMs = Date.now(),
  ): { allowed: boolean; remaining: number; retryAfterSec: number } {
    const cutoff = nowMs - windowMs;
    const prev = this.hits.get(key) ?? [];
    const recent = prev.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? nowMs;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
      this.hits.set(key, recent);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    recent.push(nowMs);
    this.hits.set(key, recent);

    if (this.hits.size > 4096) {
      for (const [k, list] of this.hits) {
        if (list.length === 0 || list[list.length - 1] <= cutoff) {
          this.hits.delete(k);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSec: 0,
    };
  }
}
