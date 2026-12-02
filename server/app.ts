import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, isAbsolute, normalize, relative, resolve } from 'node:path';
import type { OpenCityDatabase } from './db.ts';
import { handleApiRoute } from './core/httpHandler.js';
import { relayInquiryNotification, type InquiryDeliveryMode, type RelayInquiryPayload } from './relay.ts';
import { applySecurityHeaders, parseAllowedOrigins, SlidingWindowRateLimiter } from './security.ts';

const HIDDEN_ROUTE_RE = /^\/(?:api\/)?(?:admin|wp-admin|wp-login|phpmyadmin|server|src|data|node_modules)(?:\/|$)/i;
const SENSITIVE_EXTS = new Set(['.map', '.sqlite', '.sqlite-wal', '.sqlite-shm', '.db', '.ts', '.tsx', '.env']);
const MIME_TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ico': 'image/x-icon',
    '.pdf': 'application/pdf',
    '.m4a': 'audio/mp4',
    '.mp4': 'video/mp4',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav',
    '.glb': 'model/gltf-binary',
    '.gltf': 'model/gltf+json',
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

function tryServeStatic(req: IncomingMessage, res: ServerResponse, distDir: string, rawPathname: string): boolean {
    if (!distDir || !existsSync(distDir))
        return false;
    if (req.method !== 'GET' && req.method !== 'HEAD')
        return false;
    let decodedPath: string;
    try {
        decodedPath = decodeURIComponent(rawPathname);
    }
    catch {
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
        if (extLower)
            return false;
        filePath = resolve(distRoot, 'index.html');
        isSpaFallback = true;
        if (!existsSync(filePath))
            return false;
    }
    const finalExt = extname(filePath).toLowerCase();
    const isHtml = finalExt === '.html' || isSpaFallback;
    applySecurityHeaders(res, req, { isHtml });
    res.setHeader('Content-Type', MIME_TYPES[finalExt] ?? 'application/octet-stream');
    if (filePath.includes(`${resolve(distRoot, 'assets')}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
    else if (isHtml) {
        res.setHeader('Cache-Control', 'no-cache');
    }
    const size = statSync(filePath).size;
    if (!isHtml) {
        res.setHeader('Accept-Ranges', 'bytes');
    }
    const rangeHeader = !isHtml && typeof req.headers.range === 'string' ? req.headers.range : '';
    if (rangeHeader.startsWith('bytes=') && size > 0) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
        if (match && (match[1] !== '' || match[2] !== '')) {
            let start = match[1] === '' ? Math.max(0, size - Number(match[2])) : Number(match[1]);
            let end = match[1] === '' ? size - 1 : (match[2] === '' ? size - 1 : Number(match[2]));
            if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) {
                res.statusCode = 416;
                res.setHeader('Content-Range', `bytes */${size}`);
                res.end();
                return true;
            }
            end = Math.min(end, size - 1);
            res.statusCode = 206;
            res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
            res.setHeader('Content-Length', String(end - start + 1));
            if (req.method === 'HEAD') {
                res.end();
                return true;
            }
            createReadStream(filePath, { start, end }).pipe(res);
            return true;
        }
    }
    res.statusCode = 200;
    res.setHeader('Content-Length', String(size));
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
            if (HIDDEN_ROUTE_RE.test(pathname)) {
                applySecurityHeaders(res, req, { isApi: pathname.startsWith('/api/') });
                res.statusCode = 404;
                res.end(pathname.startsWith('/api/') ? JSON.stringify({ ok: false, error: 'Not found.' }) : 'Not Found');
                return;
            }
            if (!pathname.startsWith('/api/')) {
                if (tryServeStatic(req, res, distDir, pathname))
                    return;
                applySecurityHeaders(res, req);
                res.statusCode = 404;
                res.end('Not Found');
                return;
            }
            await handleApiRoute(req, res, {
                db,
                sessionSecret,
                allowedOrigins,
                rateLimiter,
                relayInquiry,
                inquiryLimitPer10Min,
                globalApiLimitPerMin,
            });
        }
        catch (err) {
            console.error('[open-city] request failed', err);
            applySecurityHeaders(res, req, { isApi: true });
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: 'Internal server error.' }));
        }
    });
}
