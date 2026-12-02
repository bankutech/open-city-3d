import { runServerlessEndpoint } from './_handler.js';

export default async function handler(req, res) {
    const rawUrl = req.url ?? '/api/inquiries';
    const pathname = new URL(rawUrl, 'http://localhost').pathname;
    const targetPath = pathname.startsWith('/api/inquiries/') ? pathname : '/api/inquiries';
    return runServerlessEndpoint(req, res, targetPath);
}
