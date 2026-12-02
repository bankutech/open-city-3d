import type { IncomingMessage, ServerResponse } from 'node:http';
import type { StoredDbProfile } from './storage.js';

export declare const COOKIE_NAME = 'oc_cid';
export declare const PROFILE_STATE_COOKIE = 'oc_pstate';
export declare function resolveRuntimeDataDir(): string;
export declare function rotateSessionSecret(secretFilePath: string): string;
export declare function loadOrCreateSessionSecret(secretFilePath: string): string;
export declare function resolveServerlessSessionSecret(secretFilePath: string): string;
export declare function parseAllowedOrigins(rawEnv?: string): Set<string>;
export declare function evaluateCorsAndCsrf(req: IncomingMessage, res: ServerResponse, allowedOrigins: Set<string>): {
    ok: boolean;
    preflightHandled: boolean;
};
export declare function parseCookies(headerValue: string | undefined): Record<string, string>;
export declare function resolveClientSession(req: IncomingMessage, res: ServerResponse, secret: string): {
    clientId: string;
    isNew: boolean;
};
export declare function readSignedProfileCookie(req: IncomingMessage, clientId: string, secret: string): StoredDbProfile | null;
export declare function writeSignedProfileCookie(req: IncomingMessage, res: ServerResponse, profile: StoredDbProfile, secret: string): void;
export declare function hashClientIp(req: IncomingMessage, secret: string): string;
export declare function applySecurityHeaders(res: ServerResponse, req?: IncomingMessage, options?: {
    isHtml?: boolean;
    isApi?: boolean;
}): void;
export declare class SlidingWindowRateLimiter {
    consume(key: string, maxRequests: number, windowMs: number, nowMs?: number): {
        allowed: boolean;
        remaining: number;
        retryAfterSec: number;
    };
}
