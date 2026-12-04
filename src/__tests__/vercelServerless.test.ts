import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import healthHandler from '../../api/health.js';
import inquiriesHandler from '../../api/inquiries.js';
import inquiryByIdHandler from '../../api/inquiries/[id].js';
import profileHandler from '../../api/profile.js';
import landmarksHandler from '../../api/stats/landmarks.js';
import landmarkVisitHandler from '../../api/stats/landmarks/[id]/visit.js';
import { applySecurityHeaders } from '../../server/core/security.js';
import { resetSharedServerlessStoreForTests } from '../../server/core/storage.js';

function listFilesRecursive(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) out.push(...listFilesRecursive(full));
        else out.push(full);
    }
    return out;
}

interface MockResponse {
    statusCode: number;
    headers: Record<string, string | number | string[]>;
    body: string;
    jsonPayload: unknown;
    setHeader(name: string, value: string | number | readonly string[]): void;
    getHeader(name: string): string | number | string[] | undefined;
    removeHeader(name: string): void;
    status(code: number): MockResponse;
    json(payload: unknown): MockResponse;
    end(chunk?: string): void;
}

function createMockRes(): MockResponse {
    const res: MockResponse = {
        statusCode: 200,
        headers: {},
        body: '',
        jsonPayload: undefined,
        setHeader(name, value) {
            this.headers[name.toLowerCase()] =
                typeof value === 'string' || typeof value === 'number' ? value : Array.from(value);
        },
        getHeader(name) {
            return this.headers[name.toLowerCase()];
        },
        removeHeader(name) {
            delete this.headers[name.toLowerCase()];
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.jsonPayload = payload;
            this.body = JSON.stringify(payload);
            return this;
        },
        end(chunk) {
            if (typeof chunk === 'string') {
                this.body += chunk;
                try {
                    this.jsonPayload = JSON.parse(this.body);
                }
                catch {
                }
            }
        },
    };
    return res;
}

function extractCookies(res: MockResponse): string {
    const raw = res.headers['set-cookie'];
    const list = Array.isArray(raw) ? raw : raw ? [String(raw)] : [];
    return list.map((c) => c.split(';')[0]).join('; ');
}

describe('Vercel deployment configuration and serverless API routes', () => {
    const prevVercel = process.env.VERCEL;
    const prevSecret = process.env.OPENCITY_SESSION_SECRET;
    const prevDbPath = process.env.OPENCITY_DB_PATH;

    beforeEach(() => {
        process.env.VERCEL = '1';
        process.env.OPENCITY_SESSION_SECRET = 'test-vercel-secret-key-0123456789abcdef';
        process.env.OPENCITY_DB_PATH = ':memory:';
        resetSharedServerlessStoreForTests();
    });

    afterEach(() => {
        resetSharedServerlessStoreForTests();
        if (prevVercel === undefined) delete process.env.VERCEL;
        else process.env.VERCEL = prevVercel;
        if (prevSecret === undefined) delete process.env.OPENCITY_SESSION_SECRET;
        else process.env.OPENCITY_SESSION_SECRET = prevSecret;
        if (prevDbPath === undefined) delete process.env.OPENCITY_DB_PATH;
        else process.env.OPENCITY_DB_PATH = prevDbPath;
    });

    it('pins Node engine to 22.x and approves esbuild install script in package.json', () => {
        const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
            engines?: { node?: string };
            allowScripts?: Record<string, boolean>;
            scripts?: Record<string, string>;
        };
        expect(pkg.engines?.node).toBe('22.x');
        expect(pkg.allowScripts?.esbuild).toBe(true);
        expect(typeof pkg.scripts?.lint).toBe('string');
    });

    it('keeps vercel.json rewrites safe for static assets, keeps /api free of .d.ts files, and places /api headers last', () => {
        const vercelCfg = JSON.parse(readFileSync(resolve(process.cwd(), 'vercel.json'), 'utf8')) as {
            rewrites: Array<{ source: string; destination: string }>;
            headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
        };
        expect(vercelCfg.rewrites.some((r) => r.destination.includes('[id]'))).toBe(false);
        expect(vercelCfg.rewrites).toEqual([
            { source: '/((?!api/|assets/|models/|music/|.*\\.[a-zA-Z0-9]+$).*)', destination: '/index.html' },
        ]);

        const apiFiles = listFilesRecursive(resolve(process.cwd(), 'api'));
        expect(apiFiles.filter((f) => f.endsWith('.ts'))).toEqual([]);
        expect(apiFiles.length).toBeGreaterThanOrEqual(7);

        const wildcardIdx = vercelCfg.headers.findIndex((h) => h.source === '/(.*)');
        const apiIdx = vercelCfg.headers.findIndex((h) => h.source === '/api/(.*)');
        expect(wildcardIdx).toBeGreaterThanOrEqual(0);
        expect(apiIdx).toBeGreaterThan(wildcardIdx);

        const htmlRes = createMockRes();
        applySecurityHeaders(
            htmlRes as unknown as import('node:http').ServerResponse,
            { headers: {} } as unknown as import('node:http').IncomingMessage,
            { isHtml: true },
        );
        expect(String(htmlRes.headers['content-security-policy'])).toContain('https://www.youtube.com');
        expect(String(htmlRes.headers['content-security-policy'])).toContain("frame-ancestors 'none'");
    });

    it('serves /api/health, /api/profile, /api/inquiries (including Buffer body + dynamic DELETE), and /api/stats/landmarks/[id]/visit under VERCEL=1', async () => {
        const baseHeaders = {
            host: 'internal-vercel.local',
            'x-forwarded-host': 'freecity.vercel.app',
            'x-forwarded-proto': 'https, http',
            origin: 'https://freecity.vercel.app',
        };

        const healthRes = createMockRes();
        await healthHandler({ method: 'GET', url: '/api/health', headers: baseHeaders, socket: { remoteAddress: '10.0.0.1' } }, healthRes);
        expect(healthRes.statusCode).toBe(200);
        expect((healthRes.jsonPayload as { ok: boolean }).ok).toBe(true);

        const createRes = createMockRes();
        await inquiriesHandler(
            {
                method: 'POST',
                url: '/api/inquiries',
                headers: { ...baseHeaders, 'content-type': 'application/json' },
                body: Buffer.from(JSON.stringify({
                    name: 'Ada Lovelace',
                    email: 'ada@example.com',
                    message: 'Testing Vercel Buffer JSON payload handling.',
                })),
                socket: { remoteAddress: '10.0.0.1' },
            },
            createRes,
        );
        expect(createRes.statusCode).toBe(201);
        const createdId = (createRes.jsonPayload as { inquiry?: { id: string } }).inquiry?.id;
        expect(createdId).toMatch(/^inq-/);

        const cookieHeader = extractCookies(createRes);
        expect(cookieHeader).toContain('oc_cid=');

        const delRes = createMockRes();
        await inquiryByIdHandler(
            {
                method: 'DELETE',
                url: `/api/inquiries/${createdId}`,
                query: { id: createdId },
                headers: { ...baseHeaders, cookie: cookieHeader },
                socket: { remoteAddress: '10.0.0.1' },
            },
            delRes,
        );
        expect(delRes.statusCode).toBe(200);
        expect((delRes.jsonPayload as { deletedId?: string }).deletedId).toBe(createdId);

        const visitRes = createMockRes();
        await landmarkVisitHandler(
            {
                method: 'POST',
                url: '/api/stats/landmarks/personal-hq/visit',
                query: { id: 'personal-hq' },
                headers: { ...baseHeaders, cookie: cookieHeader },
                socket: { remoteAddress: '10.0.0.1' },
            },
            visitRes,
        );
        expect(visitRes.statusCode).toBe(200);
        expect((visitRes.jsonPayload as { stat?: { buildingId: string; visitCount: number } }).stat?.buildingId).toBe('personal-hq');

        const statsRes = createMockRes();
        await landmarksHandler({ method: 'GET', url: '/api/stats/landmarks', headers: { ...baseHeaders, cookie: cookieHeader }, socket: { remoteAddress: '10.0.0.1' } }, statsRes);
        expect(statsRes.statusCode).toBe(200);

        const profileRes = createMockRes();
        await profileHandler({ method: 'GET', url: '/api/profile', headers: { ...baseHeaders, cookie: cookieHeader }, socket: { remoteAddress: '10.0.0.1' } }, profileRes);
        expect(profileRes.statusCode).toBe(200);
        expect((profileRes.jsonPayload as { profile?: { visitedBuildings: string[] } }).profile?.visitedBuildings).toContain('personal-hq');
    });
});
