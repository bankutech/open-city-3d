import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetSharedServerlessStoreForTests } from '../../server/core/storage.js';

const healthHandler = (await import('../../api/health.js')).default as (req: any, res: any) => Promise<void>;
const profileHandler = (await import('../../api/profile.js')).default as (req: any, res: any) => Promise<void>;
const inquiriesHandler = (await import('../../api/inquiries.js')).default as (req: any, res: any) => Promise<void>;
const inquiryDeleteHandler = (await import('../../api/inquiries/[id].js')).default as (req: any, res: any) => Promise<void>;
const landmarksHandler = (await import('../../api/stats/landmarks.js')).default as (req: any, res: any) => Promise<void>;
const landmarkVisitHandler = (await import('../../api/stats/landmarks/[id]/visit.js')).default as (req: any, res: any) => Promise<void>;

function createMockReq(opts: {
    method: string;
    url: string;
    body?: string;
    headers?: Record<string, string>;
    query?: Record<string, string>;
}) {
    const chunks = opts.body === undefined ? [] : [Buffer.from(opts.body)];
    return {
        method: opts.method,
        url: opts.url,
        headers: {
            host: 'freecity.example.com',
            ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
            ...opts.headers,
        },
        query: opts.query ?? {},
        socket: { remoteAddress: '127.0.0.1' },
        async *[Symbol.asyncIterator]() {
            for (const c of chunks)
                yield c;
        },
    };
}

function createMockRes() {
    const headers: Record<string, string | string[]> = {};
    const res: any = {
        statusCode: 200,
        body: undefined,
        headers,
        setHeader(k: string, v: string | string[]) {
            headers[k.toLowerCase()] = v;
        },
        getHeader(k: string) {
            return headers[k.toLowerCase()];
        },
        removeHeader(k: string) {
            delete headers[k.toLowerCase()];
        },
        status(code: number) {
            res.statusCode = code;
            return res;
        },
        json(data: unknown) {
            res.body = data;
            return res;
        },
        end(raw?: string) {
            if (typeof raw === 'string' && raw.startsWith('{')) {
                try {
                    res.body = JSON.parse(raw);
                }
                catch {
                    res.body = raw;
                }
            }
            return res;
        },
    };
    return res;
}

function mergeCookieJar(jar: Record<string, string>, res: ReturnType<typeof createMockRes>): string {
    const raw = res.getHeader('set-cookie');
    const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
    for (const entry of list) {
        const pair = entry.split(';')[0] ?? '';
        const eq = pair.indexOf('=');
        if (eq > 0) {
            jar[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
        }
    }
    return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
}

describe('Vercel serverless API contract parity with server/app.ts', () => {
    let tempDir = '';
    const prevSecret = process.env.OPENCITY_SESSION_SECRET;
    const prevDbPath = process.env.OPENCITY_DB_PATH;
    const prevDataDir = process.env.OPENCITY_DATA_DIR;

    beforeEach(() => {
        resetSharedServerlessStoreForTests();
        tempDir = mkdtempSync(join(tmpdir(), 'oc-vercel-parity-'));
        process.env.OPENCITY_SESSION_SECRET = 'parity-test-session-secret-0123456789abcdef';
        process.env.OPENCITY_DATA_DIR = tempDir;
        process.env.OPENCITY_DB_PATH = join(tempDir, 'parity.sqlite');
    });

    afterEach(() => {
        resetSharedServerlessStoreForTests();
        if (prevSecret === undefined) delete process.env.OPENCITY_SESSION_SECRET;
        else process.env.OPENCITY_SESSION_SECRET = prevSecret;
        if (prevDbPath === undefined) delete process.env.OPENCITY_DB_PATH;
        else process.env.OPENCITY_DB_PATH = prevDbPath;
        if (prevDataDir === undefined) delete process.env.OPENCITY_DATA_DIR;
        else process.env.OPENCITY_DATA_DIR = prevDataDir;
        rmSync(tempDir, { recursive: true, force: true });
    });

    it('exposes matching health schema and denies untrusted cross-origin requests', async () => {
        const res = createMockRes();
        await healthHandler(createMockReq({ method: 'GET', url: '/api/health' }), res);
        expect(res.statusCode).toBe(200);
        expect(res.body.ok).toBe(true);
        expect(res.body.status).toBe('healthy');
        expect(typeof res.body.database).toBe('string');
        expect(typeof res.body.emailRelayConfigured).toBe('boolean');
        expect(typeof res.body.uptimeSec).toBe('number');
        expect(res.getHeader('access-control-allow-origin')).toBeUndefined();

        const crossRes = createMockRes();
        await healthHandler(createMockReq({
            method: 'GET',
            url: '/api/health',
            headers: { origin: 'https://evil.example' },
        }), crossRes);
        expect(crossRes.statusCode).toBe(403);
    });

    it('persists signed oc_cid profiles, landmark visits, and inquiries across serverless cold resets', async () => {
        const visitRes = createMockRes();
        await landmarkVisitHandler(
            createMockReq({
                method: 'POST',
                url: '/api/stats/landmarks/personal-hq/visit',
                query: { id: 'personal-hq' },
            }),
            visitRes,
        );
        expect(visitRes.statusCode).toBe(200);
        expect(visitRes.body.ok).toBe(true);
        expect(visitRes.body.stat.buildingId).toBe('personal-hq');
        expect(visitRes.body.stat.visitCount).toBe(1);
        expect(visitRes.body.profile.visitedBuildings).toContain('personal-hq');

        const jar: Record<string, string> = {};
        const cookieHeader = mergeCookieJar(jar, visitRes);
        expect(cookieHeader).toContain('oc_cid=');
        expect(cookieHeader).toContain('oc_pstate=');

        const statsRes = createMockRes();
        await landmarksHandler(createMockReq({ method: 'GET', url: '/api/stats/landmarks' }), statsRes);
        expect(statsRes.statusCode).toBe(200);
        expect(Array.isArray(statsRes.body.landmarks)).toBe(true);
        expect(statsRes.body.landmarks.find((s: any) => s.buildingId === 'personal-hq')?.visitCount).toBe(1);

        const putProf = createMockRes();
        await profileHandler(createMockReq({
            method: 'PUT',
            url: '/api/profile',
            headers: { cookie: cookieHeader },
            body: JSON.stringify({ mayaMeetings: 4, lastHour: 15.5 }),
        }), putProf);
        expect(putProf.statusCode).toBe(200);
        expect(putProf.body.profile.mayaMeetings).toBe(4);
        expect(putProf.body.profile.visitedBuildings).toContain('personal-hq');

        const updatedCookie = mergeCookieJar(jar, putProf);

        resetSharedServerlessStoreForTests();
        process.env.OPENCITY_DB_PATH = join(tempDir, 'cold-start.sqlite');

        const getProf = createMockRes();
        await profileHandler(createMockReq({
            method: 'GET',
            url: '/api/profile',
            headers: { cookie: updatedCookie },
        }), getProf);
        expect(getProf.statusCode).toBe(200);
        expect(getProf.body.profile.mayaMeetings).toBe(4);
        expect(getProf.body.profile.visitedBuildings).toContain('personal-hq');

        const createInq = createMockRes();
        await inquiriesHandler(createMockReq({
            method: 'POST',
            url: '/api/inquiries',
            headers: { cookie: updatedCookie },
            body: JSON.stringify({
                name: 'Sagnik Tester',
                email: 'tester@example.com',
                message: 'Verifying full serverless inquiry persistence.',
            }),
        }), createInq);
        expect(createInq.statusCode).toBe(201);
        expect(createInq.body.ok).toBe(true);
        const inqId = createInq.body.inquiry.id;

        const listInq = createMockRes();
        await inquiriesHandler(createMockReq({
            method: 'GET',
            url: '/api/inquiries',
            headers: { cookie: updatedCookie },
        }), listInq);
        expect(listInq.statusCode).toBe(200);
        expect(listInq.body.inquiries.map((i: any) => i.id)).toContain(inqId);

        const forgedDel = createMockRes();
        await inquiryDeleteHandler(createMockReq({
            method: 'DELETE',
            url: `/api/inquiries/${inqId}`,
            query: { id: inqId },
            headers: { cookie: 'oc_cid=deadbeefdeadbeefdeadbeefdeadbeef.forged' },
        }), forgedDel);
        expect(forgedDel.statusCode).toBe(404);

        const ownerDel = createMockRes();
        await inquiryDeleteHandler(createMockReq({
            method: 'DELETE',
            url: `/api/inquiries/${inqId}`,
            query: { id: inqId },
            headers: { cookie: updatedCookie },
        }), ownerDel);
        expect(ownerDel.statusCode).toBe(200);
        expect(ownerDel.body.deletedId).toBe(inqId);
    });
});
