import { resolveSafeStorage } from '../store/safeStorage';
export type InquiryDeliveryMode = 'email-relayed' | 'webhook-relayed' | 'database-stored' | 'local-only';
export interface StoredInquiry {
    id: string;
    name: string;
    email: string;
    message: string;
    deliveryMode?: InquiryDeliveryMode;
    createdAt: string;
}
const STORAGE_KEY = 'open-city-inquiries-v1';
const MAX_INQUIRIES = 15;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_DELIVERY_MODES = new Set<InquiryDeliveryMode>([
    'email-relayed',
    'webhook-relayed',
    'database-stored',
    'local-only',
]);
function sanitizeText(value: unknown, maxLength: number): string {
    if (typeof value !== 'string')
        return '';
    return value
        .replace(/[\u0000-\u001F\u007F<>]/g, '')
        .trim()
        .slice(0, maxLength);
}
export function validateInquiryDraft(name: string, email: string, message: string): {
    ok: boolean;
    error?: string;
    cleanName: string;
    cleanEmail: string;
    cleanMessage: string;
} {
    const cleanName = sanitizeText(name, 80);
    const cleanEmail = sanitizeText(email, 120);
    const cleanMessage = sanitizeText(message, 1000);
    if (cleanName.length < 2) {
        return { ok: false, error: 'Please enter a name (at least 2 characters).', cleanName, cleanEmail, cleanMessage };
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.', cleanName, cleanEmail, cleanMessage };
    }
    if (cleanMessage.length < 5) {
        return { ok: false, error: 'Please enter a short message (at least 5 characters).', cleanName, cleanEmail, cleanMessage };
    }
    return { ok: true, cleanName, cleanEmail, cleanMessage };
}
function normalizeStoredEntry(raw: unknown): StoredInquiry | null {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
        return null;
    const obj = raw as Record<string, unknown>;
    const name = sanitizeText(obj.name, 80);
    const email = sanitizeText(obj.email, 120);
    const message = sanitizeText(obj.message, 1000);
    const id = sanitizeText(obj.id, 48);
    const createdAt = sanitizeText(obj.createdAt, 40);
    if (!id || !name || !EMAIL_REGEX.test(email) || !message)
        return null;
    const mode = VALID_DELIVERY_MODES.has(obj.deliveryMode as InquiryDeliveryMode)
        ? (obj.deliveryMode as InquiryDeliveryMode)
        : 'local-only';
    return {
        id,
        name,
        email,
        message,
        deliveryMode: mode,
        createdAt: createdAt || new Date().toISOString(),
    };
}
export function readContactInquiries(): StoredInquiry[] {
    try {
        const raw = resolveSafeStorage().getItem(STORAGE_KEY);
        if (!raw)
            return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed))
            return [];
        const out: StoredInquiry[] = [];
        for (const item of parsed) {
            const clean = normalizeStoredEntry(item);
            if (clean)
                out.push(clean);
            if (out.length >= MAX_INQUIRIES)
                break;
        }
        return out;
    }
    catch {
        return [];
    }
}
export function saveContactInquiry(name: string, email: string, message: string): StoredInquiry[] {
    const valid = validateInquiryDraft(name, email, message);
    if (!valid.ok) {
        throw new Error(valid.error ?? 'Invalid inquiry input.');
    }
    const entry: StoredInquiry = {
        id: `inq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: valid.cleanName,
        email: valid.cleanEmail,
        message: valid.cleanMessage,
        deliveryMode: 'local-only',
        createdAt: new Date().toISOString(),
    };
    const next = [entry, ...readContactInquiries()].slice(0, MAX_INQUIRIES);
    writeLocalInquiries(next);
    return next;
}
export function writeLocalInquiries(list: StoredInquiry[]): StoredInquiry[] {
    const normalized = list
        .map((item) => normalizeStoredEntry(item))
        .filter((item): item is StoredInquiry => item !== null)
        .slice(0, MAX_INQUIRIES);
    try {
        resolveSafeStorage().setItem(STORAGE_KEY, JSON.stringify(normalized));
    }
    catch {
    }
    return normalized;
}
export function clearContactInquiries(): void {
    try {
        resolveSafeStorage().removeItem(STORAGE_KEY);
    }
    catch {
    }
}
