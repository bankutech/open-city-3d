import type { InquiryDeliveryMode, StoredInquiry } from './inquiryStorage';
export interface BackendHealthStatus {
    ok: boolean;
    status: 'healthy' | 'degraded' | 'offline';
    database: string;
    emailRelayConfigured: boolean;
    uptimeSec: number;
}
export interface ServerProfile {
    clientId: string;
    mayaMeetings: number;
    lastHour: number;
    visitedBuildings: string[];
    updatedAt: string;
}
export interface LandmarkVisitStat {
    buildingId: string;
    visitCount: number;
    lastVisitedAt: string | null;
}
function canUseBrowserFetch(): boolean {
    return typeof window !== 'undefined' && typeof fetch === 'function';
}
export async function fetchApiHealth(): Promise<BackendHealthStatus> {
    if (!canUseBrowserFetch()) {
        return {
            ok: false,
            status: 'offline',
            database: 'none',
            emailRelayConfigured: false,
            uptimeSec: 0,
        };
    }
    try {
        const res = await fetch('/api/health', { credentials: 'same-origin' });
        if (!res.ok)
            throw new Error('Health check failed');
        const data = (await res.json()) as Partial<BackendHealthStatus>;
        return {
            ok: Boolean(data.ok),
            status: data.ok ? 'healthy' : 'degraded',
            database: typeof data.database === 'string' ? data.database : 'sqlite',
            emailRelayConfigured: Boolean(data.emailRelayConfigured),
            uptimeSec: typeof data.uptimeSec === 'number' ? data.uptimeSec : 0,
        };
    }
    catch {
        return {
            ok: false,
            status: 'offline',
            database: 'none',
            emailRelayConfigured: false,
            uptimeSec: 0,
        };
    }
}
export async function fetchServerInquiries(): Promise<{
    online: boolean;
    inquiries: StoredInquiry[];
    emailRelayConfigured: boolean;
}> {
    if (!canUseBrowserFetch()) {
        return { online: false, inquiries: [], emailRelayConfigured: false };
    }
    try {
        const res = await fetch('/api/inquiries', { credentials: 'same-origin' });
        if (!res.ok)
            return { online: false, inquiries: [], emailRelayConfigured: false };
        const data = (await res.json()) as {
            inquiries?: StoredInquiry[];
            emailRelayConfigured?: boolean;
        };
        return {
            online: true,
            inquiries: Array.isArray(data.inquiries) ? data.inquiries : [],
            emailRelayConfigured: Boolean(data.emailRelayConfigured),
        };
    }
    catch {
        return { online: false, inquiries: [], emailRelayConfigured: false };
    }
}
export async function submitServerInquiry(payload: {
    name: string;
    email: string;
    message: string;
    _gotcha?: string;
}): Promise<{
    ok: true;
    inquiry: StoredInquiry;
    emailRelayConfigured: boolean;
} | {
    ok: false;
    offline: boolean;
    error: string;
    status?: number;
}> {
    if (!canUseBrowserFetch()) {
        return { ok: false, offline: true, error: 'Browser fetch unavailable.' };
    }
    try {
        const res = await fetch('/api/inquiries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
            ok?: boolean;
            error?: string;
            inquiry?: StoredInquiry;
            emailRelayConfigured?: boolean;
        };
        if (!res.ok || !data.ok || !data.inquiry) {
            return {
                ok: false,
                offline: false,
                status: res.status,
                error: data.error || 'Could not submit inquiry.',
            };
        }
        return {
            ok: true,
            inquiry: {
                ...data.inquiry,
                deliveryMode: (data.inquiry.deliveryMode ?? 'database-stored') as InquiryDeliveryMode,
            },
            emailRelayConfigured: Boolean(data.emailRelayConfigured),
        };
    }
    catch {
        return { ok: false, offline: true, error: 'Backend server is currently unreachable.' };
    }
}
export async function deleteServerInquiry(id: string): Promise<boolean> {
    if (!canUseBrowserFetch())
        return false;
    try {
        const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            credentials: 'same-origin',
        });
        return res.ok;
    }
    catch {
        return false;
    }
}
export async function fetchServerProfile(): Promise<ServerProfile | null> {
    if (!canUseBrowserFetch())
        return null;
    try {
        const res = await fetch('/api/profile', { credentials: 'same-origin' });
        if (!res.ok)
            return null;
        const data = (await res.json()) as {
            profile?: ServerProfile;
        };
        return data.profile ?? null;
    }
    catch {
        return null;
    }
}
export async function updateServerProfile(patch: {
    mayaMeetings?: number;
    lastHour?: number;
    visitedBuildings?: string[];
}): Promise<ServerProfile | null> {
    if (!canUseBrowserFetch())
        return null;
    try {
        const res = await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(patch),
        });
        if (!res.ok)
            return null;
        const data = (await res.json()) as {
            profile?: ServerProfile;
        };
        return data.profile ?? null;
    }
    catch {
        return null;
    }
}
export async function fetchLandmarkStats(): Promise<LandmarkVisitStat[] | null> {
    if (!canUseBrowserFetch())
        return null;
    try {
        const res = await fetch('/api/stats/landmarks', { credentials: 'same-origin' });
        if (!res.ok)
            return null;
        const data = (await res.json()) as {
            landmarks?: LandmarkVisitStat[];
        };
        return Array.isArray(data.landmarks) ? data.landmarks : null;
    }
    catch {
        return null;
    }
}
export async function recordServerLandmarkVisit(buildingId: string): Promise<LandmarkVisitStat | null> {
    if (!canUseBrowserFetch())
        return null;
    try {
        const res = await fetch(`/api/stats/landmarks/${encodeURIComponent(buildingId)}/visit`, {
            method: 'POST',
            credentials: 'same-origin',
        });
        if (!res.ok)
            return null;
        const data = (await res.json()) as {
            stat?: LandmarkVisitStat;
        };
        return data.stat ?? null;
    }
    catch {
        return null;
    }
}
