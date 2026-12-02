import { resolve } from 'node:path';
import { handleApiRoute } from '../server/core/httpHandler.js';
import {
    parseAllowedOrigins,
    resolveRuntimeDataDir,
    resolveServerlessSessionSecret,
    SlidingWindowRateLimiter,
} from '../server/core/security.js';
import { getSharedServerlessStore } from '../server/core/storage.js';

const serverlessRateLimiter = new SlidingWindowRateLimiter();

export async function runServerlessEndpoint(req, res, pathnameOverride) {
    const db = await getSharedServerlessStore();
    const secretPath = process.env.OPENCITY_SESSION_SECRET_FILE?.trim() || resolve(resolveRuntimeDataDir(), '.session-secret');
    const sessionSecret = resolveServerlessSessionSecret(secretPath);
    await handleApiRoute(req, res, {
        db,
        sessionSecret,
        allowedOrigins: parseAllowedOrigins(),
        rateLimiter: serverlessRateLimiter,
        pathnameOverride,
        requireJsonContentType: Boolean(req.headers?.['content-type']),
        persistProfileCookie: true,
    });
}
