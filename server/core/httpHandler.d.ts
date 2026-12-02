import type { IncomingMessage, ServerResponse } from 'node:http';
import type { InquiryDeliveryMode, RelayInquiryPayload } from './relay.js';
import type { SlidingWindowRateLimiter } from './security.js';
import type { OpenCityStore } from './storage.js';

export interface ApiHandlerContext {
    db: OpenCityStore;
    sessionSecret: string;
    allowedOrigins?: Set<string>;
    rateLimiter?: SlidingWindowRateLimiter;
    relayInquiry?: (payload: RelayInquiryPayload) => Promise<InquiryDeliveryMode>;
    inquiryLimitPer10Min?: number;
    globalApiLimitPerMin?: number;
    pathnameOverride?: string;
    requireJsonContentType?: boolean;
    persistProfileCookie?: boolean;
}

export declare class HttpPayloadError extends Error {
    readonly statusCode: number;
    constructor(statusCode: number, message: string);
}

export declare function readJsonBody(req: IncomingMessage, options?: {
    requireJsonContentType?: boolean;
}): Promise<unknown>;
export declare function sendApiJson(res: ServerResponse, req: IncomingMessage, status: number, payload: unknown): void;
export declare function handleApiRoute(req: IncomingMessage, res: ServerResponse, context: ApiHandlerContext): Promise<void>;
