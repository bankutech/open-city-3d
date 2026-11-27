export const VALID_LANDMARK_IDS = new Set<string>([
  'personal-hq',
  'youtube-studio',
  'ai-research-center',
  'project-lab',
  'tech-campus',
  'gaming-center',
  'grand-cinema',
  'social-hub',
  'soundstage',
  'open-university',
  'harbor-commerce',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeControlText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export interface ValidatedInquiryInput {
  ok: true;
  name: string;
  email: string;
  message: string;
}

export interface RejectedInquiryInput {
  ok: false;
  code: 'INVALID_BODY' | 'BOT_HONEYPOT' | 'VALIDATION_ERROR';
  error: string;
}

export function validateInquiryPayload(
  body: unknown,
): ValidatedInquiryInput | RejectedInquiryInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, code: 'INVALID_BODY', error: 'Request body must be a JSON object.' };
  }
  const raw = body as Record<string, unknown>;
  if (typeof raw._gotcha === 'string' && raw._gotcha.trim().length > 0) {
    return { ok: false, code: 'BOT_HONEYPOT', error: 'Submission rejected.' };
  }

  const name = sanitizeControlText(raw.name, 80);
  const email = sanitizeControlText(raw.email, 120);
  const message = sanitizeControlText(raw.message, 1000);

  if (name.length < 2) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Please enter a name (at least 2 characters).',
    };
  }
  if (!EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Please enter a valid email address.',
    };
  }
  if (message.length < 5) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Please enter a short message (at least 5 characters).',
    };
  }

  return { ok: true, name, email, message };
}

export interface ProfilePayload {
  mayaMeetings: number;
  lastHour: number;
  visitedBuildings: string[];
}

export function validateProfilePayload(
  body: unknown,
): { ok: true; data: Partial<ProfilePayload> } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Profile payload must be a JSON object.' };
  }
  const raw = body as Record<string, unknown>;
  const data: Partial<ProfilePayload> = {};

  if (raw.mayaMeetings !== undefined) {
    if (typeof raw.mayaMeetings !== 'number' || !Number.isFinite(raw.mayaMeetings)) {
      return { ok: false, error: 'mayaMeetings must be a finite number.' };
    }
    data.mayaMeetings = Math.min(999999, Math.max(0, Math.floor(raw.mayaMeetings)));
  }

  if (raw.lastHour !== undefined) {
    if (typeof raw.lastHour !== 'number' || !Number.isFinite(raw.lastHour)) {
      return { ok: false, error: 'lastHour must be a finite number.' };
    }
    data.lastHour = raw.lastHour < 0 ? -1 : Math.min(24, raw.lastHour);
  }

  if (raw.visitedBuildings !== undefined) {
    if (!Array.isArray(raw.visitedBuildings)) {
      return { ok: false, error: 'visitedBuildings must be an array.' };
    }
    const clean: string[] = [];
    for (const item of raw.visitedBuildings) {
      if (typeof item === 'string' && VALID_LANDMARK_IDS.has(item) && !clean.includes(item)) {
        clean.push(item);
      }
      if (clean.length >= 20) break;
    }
    data.visitedBuildings = clean;
  }

  return { ok: true, data };
}

export function isValidLandmarkId(id: string): boolean {
  return VALID_LANDMARK_IDS.has(id);
}
