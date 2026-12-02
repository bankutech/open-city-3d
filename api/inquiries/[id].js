import { runServerlessEndpoint } from '../_handler.js';

export default async function handler(req, res) {
    const id = typeof req.query?.id === 'string'
        ? req.query.id
        : new URL(req.url ?? '/', 'http://localhost').pathname.split('/').pop() ?? '';
    return runServerlessEndpoint(req, res, `/api/inquiries/${encodeURIComponent(id)}`);
}
