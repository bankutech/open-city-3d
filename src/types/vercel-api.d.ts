interface VercelServerlessRequest {
    method?: string;
    url?: string;
    headers?: Record<string, string | string[] | undefined>;
    query?: Record<string, string | string[] | undefined>;
    body?: unknown;
    socket?: { remoteAddress?: string };
}

interface VercelServerlessResponse {
    statusCode?: number;
    setHeader(name: string, value: string | string[]): void;
    getHeader?(name: string): string | string[] | number | undefined;
    removeHeader?(name: string): void;
    status?(code: number): VercelServerlessResponse;
    json?(body: unknown): void;
    end(chunk?: string): void;
}

type VercelServerlessHandler = (req: VercelServerlessRequest, res: VercelServerlessResponse) => Promise<void>;

declare module '*api/health.js' {
    const handler: VercelServerlessHandler;
    export default handler;
}

declare module '*api/inquiries.js' {
    const handler: VercelServerlessHandler;
    export default handler;
}

declare module '*api/inquiries/[id].js' {
    const handler: VercelServerlessHandler;
    export default handler;
}

declare module '*api/profile.js' {
    const handler: VercelServerlessHandler;
    export default handler;
}

declare module '*api/stats/landmarks.js' {
    const handler: VercelServerlessHandler;
    export default handler;
}

declare module '*api/stats/landmarks/[id]/visit.js' {
    const handler: VercelServerlessHandler;
    export default handler;
}
