import { describe, expect, it } from 'vitest';
const profilePath = '../../api/profile.js';
const handler = (await import(profilePath)).default as (...args: any[]) => any;
function mockReq(method: string, body?: string) {
    const chunks = body === undefined ? [] : [Buffer.from(body)];
    return {
        method,
        headers: {},
        async *[Symbol.asyncIterator]() {
            for (const c of chunks)
                yield c;
        },
    } as any;
}
function mockRes() {
    const res: any = { statusCode: 200, body: undefined, headers: {} };
    res.setHeader = (k: string, v: string) => { res.headers[k] = v; };
    res.status = (code: number) => { res.statusCode = code; return res; };
    res.json = (data: unknown) => { res.body = data; return res; };
    res.end = () => res;
    return res;
}
describe('api/profile PUT validation', () => {
    it('rejects a JSON null body with 400 instead of throwing', async () => {
        const res = mockRes();
        await handler(mockReq('PUT', 'null'), res);
        expect(res.statusCode).toBe(400);
        expect(res.body.ok).toBe(false);
    });
    it('rejects arrays and scalars', async () => {
        for (const body of ['[1,2]', '5', '"hi"']) {
            const res = mockRes();
            await handler(mockReq('PUT', body), res);
            expect(res.statusCode).toBe(400);
        }
    });
    it('rejects bodies over 16 KB with 413', async () => {
        const res = mockRes();
        await handler(mockReq('PUT', JSON.stringify({ visitedBuildings: ['x'.repeat(20000)] })), res);
        expect(res.statusCode).toBe(413);
    });
    it('accepts a valid object', async () => {
        const res = mockRes();
        await handler(mockReq('PUT', JSON.stringify({ mayaMeetings: 3 })), res);
        expect(res.statusCode).toBe(200);
        expect(res.body.ok).toBe(true);
    });
});
