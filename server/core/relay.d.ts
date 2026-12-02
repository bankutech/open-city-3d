export type InquiryDeliveryMode = 'email-relayed' | 'webhook-relayed' | 'database-stored';
export interface RelayInquiryPayload {
    id: string;
    name: string;
    email: string;
    message: string;
    createdAt: string;
}
export declare function isOutboundRelayConfigured(): boolean;
export declare function relayInquiryNotification(payload: RelayInquiryPayload): Promise<InquiryDeliveryMode>;
