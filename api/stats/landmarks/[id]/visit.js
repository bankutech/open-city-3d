import { runServerlessEndpoint } from '../../../_handler.js';

export default async function handler(req, res) {
    const id = typeof req.query?.id === 'string'
        ? req.query.id
        : new URL(req.url ?? '/', 'http://localhost').pathname.split('/').slice(-2, -1)[0] ?? '';
    return runServerlessEndpoint(req, res, `/api/stats/landmarks/${encodeURIComponent(id)}/visit`);
}
