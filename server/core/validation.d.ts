export declare const VALID_LANDMARK_IDS: Set<string>;
export declare function sanitizeControlText(value: unknown, maxLength: number): string;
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
export declare function validateInquiryPayload(body: unknown): ValidatedInquiryInput | RejectedInquiryInput;
export interface ProfilePayload {
    mayaMeetings: number;
    lastHour: number;
    visitedBuildings: string[];
}
export declare function validateProfilePayload(body: unknown): {
    ok: true;
    data: Partial<ProfilePayload>;
} | {
    ok: false;
    error: string;
};
export declare function isValidLandmarkId(id: string): boolean;
