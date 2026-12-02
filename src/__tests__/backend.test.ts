import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createOpenCityApp } from '../../server/app.ts';
import { OpenCityDatabase } from '../../server/db.ts';
import { SlidingWindowRateLimiter } from '../../server/security.ts';
function extractCookie(res: Response): string {
    const raw = res.headers.get('set-cookie');
    if (!raw)
        return '';
    return raw.split(';')[0] ?? '';
}
describe('Open City SQLite backend API & security controls', () => {
    const cleanups: (() => Promise<void>)[] = [];
    afterEach(async () => {
        while (cleanups.length > 0) {
            const fn = cleanups.pop();
            if (fn)
                await fn();
        }
    });
    async function bootTestServer(opts: {
        inquiryLimit?: number;
        distDir?: string;
        emailMode?: boolean;
    } = {}) {
        const db = new OpenCityDatabase(':memory:');
        const server = createOpenCityApp({
            db,
            sessionSecret: 'test-session-secret-0123456789abcdef',
            distDir: opts.distDir,
            rateLimiter: new SlidingWindowRateLimiter(),
            inquiryLimitPer10Min: opts.inquiryLimit ?? 5,
            relayInquiry: opts.emailMode ? async () => 'email-relayed' : async () => 'database-stored',
        });
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const addr = server.address() as AddressInfo;
        const baseUrl = `http://127.0.0.1:${addr.port}`;
        cleanups.push(async () => {
            await new Promise<void>((resolve) => server.close(() => resolve()));
            db.close();
        });
        return { baseUrl, db };
    }
    it('returns healthy status with SQLite connectivity and HTTP security headers', async () => {
        const { baseUrl } = await bootTestServer();
        const res = await fetch(`${baseUrl}/api/health`);
        expect(res.status).toBe(200);
        expect(res.headers.get('x-content-type-options')).toBe('nosniff');
        expect(res.headers.get('x-frame-options')).toBe('DENY');
        expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
        expect(res.headers.get('cache-control')).toBe('no-store');
        const body = (await res.json()) as {
            ok: boolean;
            database: string;
            status: string;
        };
        expect(body.ok).toBe(true);
        expect(body.status).toBe('healthy');
        expect(body.database).toBe('sqlite-wal');
    });
    it('persists inquiries scoped to signed visitor cookies and prevents cross-visitor access or deletion', async () => {
        const { baseUrl } = await bootTestServer({ emailMode: true });
        const createRes = await fetch(`${baseUrl}/api/inquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: '<b>Alice</b>',
                email: 'alice@example.com',
                message: 'Interested in building a 3D map experience <script>alert(1)</script>.',
            }),
        });
        expect(createRes.status).toBe(201);
        const cookieA = extractCookie(createRes);
        expect(cookieA).toContain('oc_cid=');
        const created = (await createRes.json()) as {
            ok: boolean;
            inquiry: {
                id: string;
                name: string;
                message: string;
                deliveryMode: string;
            };
        };
        expect(created.ok).toBe(true);
        expect(created.inquiry.name).toBe('bAlice/b');
        expect(created.inquiry.message).not.toContain('<script>');
        expect(created.inquiry.deliveryMode).toBe('email-relayed');
        const ownerListRes = await fetch(`${baseUrl}/api/inquiries`, { headers: { Cookie: cookieA } });
        const ownerList = (await ownerListRes.json()) as {
            inquiries: {
                id: string;
            }[];
        };
        expect(ownerList.inquiries.map((i) => i.id)).toContain(created.inquiry.id);
        const intruderListRes = await fetch(`${baseUrl}/api/inquiries`, {
            headers: { Cookie: 'oc_cid=deadbeefdeadbeefdeadbeefdeadbeef.forgedsignature' },
        });
        const intruderList = (await intruderListRes.json()) as {
            inquiries: {
                id: string;
            }[];
        };
        expect(intruderList.inquiries).toHaveLength(0);
        const intruderDelRes = await fetch(`${baseUrl}/api/inquiries/${created.inquiry.id}`, {
            method: 'DELETE',
            headers: { Cookie: 'oc_cid=deadbeefdeadbeefdeadbeefdeadbeef.forgedsignature' },
        });
        expect(intruderDelRes.status).toBe(404);
        const ownerDelRes = await fetch(`${baseUrl}/api/inquiries/${created.inquiry.id}`, {
            method: 'DELETE',
            headers: { Cookie: cookieA },
        });
        expect(ownerDelRes.status).toBe(200);
    });
    it('rejects honeypot spam, malformed JSON, unsupported media types, oversized bodies, and rate limits', async () => {
        const { baseUrl } = await bootTestServer({ inquiryLimit: 5 });
        const badType = await fetch(`${baseUrl}/api/inquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: 'hello',
        });
        expect(badType.status).toBe(415);
        const tooLarge = await fetch(`${baseUrl}/api/inquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Big', email: 'a@b.co', message: 'x'.repeat(20000) }),
        });
        expect(tooLarge.status).toBe(413);
        const bot = await fetch(`${baseUrl}/api/inquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Bot',
                email: 'bot@spam.example',
                message: 'Buy links now please',
                _gotcha: 'filled-by-bot',
            }),
        });
        expect(bot.status).toBe(400);
        const freshServer = await bootTestServer({ inquiryLimit: 2 });
        const post = () => fetch(`${freshServer.baseUrl}/api/inquiries`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Visitor',
                email: 'visitor@example.com',
                message: 'Valid inquiry payload number one.',
            }),
        });
        expect((await post()).status).toBe(201);
        expect((await post()).status).toBe(201);
        const rateLimited = await post();
        expect(rateLimited.status).toBe(429);
        expect(Number(rateLimited.headers.get('retry-after'))).toBeGreaterThanOrEqual(1);
    });
    it('records landmark visit telemetry and syncs visitor resident memory safely', async () => {
        const { baseUrl } = await bootTestServer();
        const visit1 = await fetch(`${baseUrl}/api/stats/landmarks/personal-hq/visit`, {
            method: 'POST',
        });
        expect(visit1.status).toBe(200);
        const cookie = extractCookie(visit1);
        const v1Body = (await visit1.json()) as {
            stat: {
                visitCount: number;
            };
            profile: {
                visitedBuildings: string[];
            };
        };
        expect(v1Body.stat.visitCount).toBe(1);
        expect(v1Body.profile.visitedBuildings).toContain('personal-hq');
        const badLandmark = await fetch(`${baseUrl}/api/stats/landmarks/not-real-place/visit`, {
            method: 'POST',
            headers: { Cookie: cookie },
        });
        expect(badLandmark.status).toBe(400);
        expect(((await badLandmark.json()) as { code?: string }).code).toBe('INVALID_LANDMARK');
        const profPut = await fetch(`${baseUrl}/api/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Cookie: cookie },
            body: JSON.stringify({
                mayaMeetings: 6,
                lastHour: 17.5,
                visitedBuildings: ['ai-research-center', 'fake-building'],
            }),
        });
        expect(profPut.status).toBe(200);
        const profGet = await fetch(`${baseUrl}/api/profile`, { headers: { Cookie: cookie } });
        const profData = (await profGet.json()) as {
            profile: {
                mayaMeetings: number;
                lastHour: number;
                visitedBuildings: string[];
            };
        };
        expect(profData.profile.mayaMeetings).toBe(6);
        expect(profData.profile.lastHour).toBe(17.5);
        expect(profData.profile.visitedBuildings).toContain('ai-research-center');
        expect(profData.profile.visitedBuildings).not.toContain('fake-building');
    });
    it('serves production static HTML with HTTP CSP including frame-ancestors and blocks path traversal', async () => {
        const tmpDist = mkdtempSync(join(tmpdir(), 'oc-dist-'));
        mkdirSync(join(tmpDist, 'assets'), { recursive: true });
        writeFileSync(join(tmpDist, 'index.html'), '<!doctype html><html><body>OK</body></html>');
        cleanups.push(async () => {
            rmSync(tmpDist, { recursive: true, force: true });
        });
        const { baseUrl } = await bootTestServer({ distDir: tmpDist });
        const htmlRes = await fetch(`${baseUrl}/`);
        expect(htmlRes.status).toBe(200);
        const csp = htmlRes.headers.get('content-security-policy') ?? '';
        expect(csp).toContain("frame-ancestors 'none'");
        expect(htmlRes.headers.get('x-frame-options')).toBe('DENY');
        const traversal = await fetch(`${baseUrl}/../../package.json`);
        expect(traversal.status).not.toBe(200);
    });
});
