import { runServerlessEndpoint } from '../_handler.js';

export default async function handler(req, res) {
    const rawUrl = req.url ?? '/api/stats/landmarks';
    const pathname = new URL(rawUrl, 'http://localhost').pathname;
    const targetPath = pathname.startsWith('/api/stats/landmarks/') ? pathname : '/api/stats/landmarks';
    return runServerlessEndpoint(req, res, targetPath);
}
