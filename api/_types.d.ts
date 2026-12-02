/**
 * Structural types for the Vercel Node serverless entry points.
 *
 * The handlers are plain JavaScript so Vercel can run them directly, but the
 * parity test imports them from TypeScript. Without these declarations the
 * project reports TS7016 for every handler and `tsc -b` (npm run build) fails.
 */

export interface ServerlessRequest {
    method?: string;
    url?: string;
    headers?: Record<string, string | string[] | undefined>;
    query?: Record<string, string | string[] | undefined>;
    body?: unknown;
    socket?: { remoteAddress?: string };
}

export interface ServerlessResponse {
    statusCode: number;
    setHeader(name: string, value: string | number | readonly string[]): unknown;
    getHeader(name: string): string | number | string[] | undefined;
    removeHeader(name: string): void;
    end(chunk?: unknown): unknown;
    status?(code: number): ServerlessResponse;
    json?(payload: unknown): ServerlessResponse;
}

export type ServerlessHandler = (req: ServerlessRequest, res: ServerlessResponse) => Promise<void>;
