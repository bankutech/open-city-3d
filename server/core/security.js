import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { VALID_LANDMARK_IDS } from './validation.js';

export const COOKIE_NAME = 'oc_cid';
export const PROFILE_STATE_COOKIE = 'oc_pstate';
const UUID_V4_OR_TOKEN_RE = /^[a-zA-Z0-9_-]{16,64}$/;

export function resolveRuntimeDataDir() {
    const override = process.env.OPENCITY_DATA_DIR?.trim();
    if (override)
        return resolve(override);
    if (process.env.VERCEL === '1') {
        return resolve(tmpdir(), 'open-city-3d-data');
    }
    try {
        const home = homedir();
        if (home)
            return resolve(home, '.open-city-3d', 'data');
    }
    catch {
    }
    return resolve(tmpdir(), 'open-city-3d-data');
}

export function rotateSessionSecret(secretFilePath) {
    const dir = dirname(secretFilePath);
    mkdirSync(dir, { recursive: true });
    try {
        chmodSync(dir, 0o700);
    }
    catch {
    }
    const generated = randomBytes(32).toString('hex');
    writeFileSync(secretFilePath, generated, { mode: 0o600 });
    return generated;
}

export function loadOrCreateSessionSecret(secretFilePath) {
    const fromEnv = process.env.OPENCITY_SESSION_SECRET?.trim();
    if (fromEnv && fromEnv.length >= 16)
        return fromEnv;
    if (process.env.NODE_ENV === 'production') {
        throw new Error('OPENCITY_SESSION_SECRET (16+ chars) is required when NODE_ENV=production.');
    }
    try {
        if (existsSync(secretFilePath)) {
            const existing = readFileSync(secretFilePath, 'utf8').trim();
            if (existing.length >= 32)
                return existing;
        }
        return rotateSessionSecret(secretFilePath);
    }
    catch (err) {
        console.error('[open-city] could not persist session secret; sessions reset on restart', err);
        return randomBytes(32).toString('hex');
    }
}

export function resolveServerlessSessionSecret(secretFilePath) {
    const fromEnv = process.env.OPENCITY_SESSION_SECRET?.trim();
    if (fromEnv && fromEnv.length >= 16)
        return fromEnv;
    if (process.env.VERCEL === '1') {
        const seed = process.env.VERCEL_PROJECT_ID || process.env.VERCEL_URL || 'open-city-vercel-default';
        return createHmac('sha256', 'open-city-serverless-fallback').update(seed).digest('hex');
    }
    return loadOrCreateSessionSecret(secretFilePath);
}

export function parseAllowedOrigins(rawEnv = process.env.OPENCITY_CORS_ORIGIN) {
    const set = new Set();
    if (!rawEnv)
        return set;
    for (const part of rawEnv.split(',')) {
        const trimmed = part.trim();
        if (!trimmed || trimmed === '*')
            continue;
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                set.add(parsed.origin);
            }
        }
        catch {
        }
    }
    return set;
}

function appendSetCookie(res, cookieStr) {
    if (!res.setHeader)
        return;
    const prev = res.getHeader?.('Set-Cookie');
    if (!prev) {
        res.setHeader('Set-Cookie', cookieStr);
        return;
    }
    const list = Array.isArray(prev) ? prev.map(String) : [String(prev)];
    res.setHeader('Set-Cookie', [...list, cookieStr]);
}

function firstHeaderValue(value) {
    if (Array.isArray(value))
        return firstHeaderValue(value[0]);
    if (typeof value !== 'string')
        return '';
    return value.split(',')[0]?.trim() ?? '';
}

function isHttpsRequest(req) {
    const proto = firstHeaderValue(req?.headers?.['x-forwarded-proto']).toLowerCase();
    return proto === 'https' || process.env.VERCEL === '1';
}

export function evaluateCorsAndCsrf(req, res, allowedOrigins) {
    const headers = req.headers ?? {};
    const originHeader = headers.origin;
    const host = firstHeaderValue(headers.host);
    const forwardedHost = firstHeaderValue(headers['x-forwarded-host']);
    const proto = isHttpsRequest(req) ? 'https' : 'http';
    const expectedSameOrigins = new Set();
    if (host)
        expectedSameOrigins.add(`${proto}://${host}`);
    if (forwardedHost)
        expectedSameOrigins.add(`${proto}://${forwardedHost}`);
    const method = (req.method ?? 'GET').toUpperCase();
    if (originHeader) {
        const isSameOrigin = expectedSameOrigins.has(originHeader);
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
    const secFetchSite = headers['sec-fetch-site'];
    if (secFetchSite === 'cross-site' &&
        (method === 'POST' || method === 'PUT' || method === 'DELETE')) {
        return { ok: false, preflightHandled: false };
    }
    return { ok: true, preflightHandled: false };
}

function signValue(value, secret) {
    return createHmac('sha256', secret).update(value).digest('base64url');
}

function verifySignature(value, sig, secret) {
    const expectedSig = signValue(value, secret);
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    return a.length === b.length && timingSafeEqual(a, b);
}

export function parseCookies(headerValue) {
    const out = {};
    if (!headerValue)
        return out;
    for (const part of headerValue.split(';')) {
        const eq = part.indexOf('=');
        if (eq <= 0)
            continue;
        const key = part.slice(0, eq).trim();
        const val = part.slice(eq + 1).trim();
        if (!key)
            continue;
        try {
            out[key] = decodeURIComponent(val);
        }
        catch {
            continue;
        }
    }
    return out;
}

export function resolveClientSession(req, res, secret) {
    const cookies = parseCookies(req.headers?.cookie);
    const raw = cookies[COOKIE_NAME];
    if (raw) {
        const dot = raw.indexOf('.');
        if (dot > 0) {
            const cid = raw.slice(0, dot);
            const sig = raw.slice(dot + 1);
            if (UUID_V4_OR_TOKEN_RE.test(cid) && verifySignature(cid, sig, secret)) {
                return { clientId: cid, isNew: false };
            }
        }
    }
    const clientId = randomBytes(16).toString('hex');
    const token = `${clientId}.${signValue(clientId, secret)}`;
    const isHttps = isHttpsRequest(req) || process.env.NODE_ENV === 'production';
    const attrs = [
        `${COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        'Max-Age=2592000',
    ];
    if (isHttps)
        attrs.push('Secure');
    appendSetCookie(res, attrs.join('; '));
    return { clientId, isNew: true };
}

export function readSignedProfileCookie(req, clientId, secret) {
    const cookies = parseCookies(req.headers?.cookie);
    const raw = cookies[PROFILE_STATE_COOKIE];
    if (!raw)
        return null;
    const dot = raw.indexOf('.');
    if (dot <= 0)
        return null;
    const encoded = raw.slice(0, dot);
    const sig = raw.slice(dot + 1);
    if (!verifySignature(encoded, sig, secret))
        return null;
    try {
        const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || parsed.clientId !== clientId)
            return null;
        return {
            clientId,
            mayaMeetings: typeof parsed.mayaMeetings === 'number' && Number.isFinite(parsed.mayaMeetings)
                ? Math.max(0, Math.min(999999, Math.floor(parsed.mayaMeetings)))
                : 0,
            lastHour: typeof parsed.lastHour === 'number' && Number.isFinite(parsed.lastHour)
                ? (parsed.lastHour < 0 ? -1 : Math.min(24, parsed.lastHour))
                : -1,
            visitedBuildings: Array.isArray(parsed.visitedBuildings)
                ? parsed.visitedBuildings.filter((id) => typeof id === 'string' && VALID_LANDMARK_IDS.has(id)).slice(0, 20)
                : [],
            updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        };
    }
    catch {
        return null;
    }
}

export function writeSignedProfileCookie(req, res, profile, secret) {
    const compact = {
        clientId: profile.clientId,
        mayaMeetings: profile.mayaMeetings,
        lastHour: profile.lastHour,
        visitedBuildings: profile.visitedBuildings.slice(0, 20),
        updatedAt: profile.updatedAt,
    };
    const encoded = Buffer.from(JSON.stringify(compact), 'utf8').toString('base64url');
    const token = `${encoded}.${signValue(encoded, secret)}`;
    if (token.length > 3600)
        return;
    const isHttps = isHttpsRequest(req) || process.env.NODE_ENV === 'production';
    const attrs = [
        `${PROFILE_STATE_COOKIE}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        'Max-Age=2592000',
    ];
    if (isHttps)
        attrs.push('Secure');
    appendSetCookie(res, attrs.join('; '));
}

export function hashClientIp(req, secret) {
    const trustProxy = process.env.OPENCITY_TRUST_PROXY === '1' || process.env.VERCEL === '1';
    const forwarded = req.headers?.['x-forwarded-for'];
    const firstHop = trustProxy && typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined;
    const ip = firstHop || req.socket?.remoteAddress || 'unknown';
    return createHmac('sha256', secret).update(ip).digest('hex').slice(0, 32);
}

const HTTP_CSP = [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "connect-src 'self' blob: data: https:",
    "worker-src 'self' blob:",
    "media-src 'self' blob: data:",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' mailto:",
    "frame-ancestors 'none'",
].join('; ');

export function applySecurityHeaders(res, req, options = {}) {
    res.removeHeader?.('X-Powered-By');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    if (isHttpsRequest(req)) {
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
    hits = new Map();
    consume(key, maxRequests, windowMs, nowMs = Date.now()) {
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

