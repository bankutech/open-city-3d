import { runServerlessEndpoint } from '../../../_handler.js';

export default async function handler(req, res) {
    const queryId = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
    const rawId = typeof queryId === 'string' && queryId.length > 0
        ? queryId
        : new URL(req.url ?? '/', 'http://localhost').pathname.split('/').filter(Boolean).slice(-2, -1)[0] ?? '';
    let decodedId = rawId;
    try {
        decodedId = decodeURIComponent(rawId);
    }
    catch {
        decodedId = rawId;
    }
    return runServerlessEndpoint(req, res, `/api/stats/landmarks/${encodeURIComponent(decodedId)}/visit`);
}
