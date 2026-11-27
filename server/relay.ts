export type InquiryDeliveryMode = 'email-relayed' | 'webhook-relayed' | 'database-stored';

export interface RelayInquiryPayload {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export function isOutboundRelayConfigured(): boolean {
  const hasResend = Boolean(
    process.env.RESEND_API_KEY?.trim() && process.env.CONTACT_TO_EMAIL?.trim(),
  );
  const webhook = process.env.CONTACT_WEBHOOK_URL?.trim();
  const hasWebhook = Boolean(webhook && webhook.startsWith('https://'));
  return hasResend || hasWebhook;
}

/** Optionally forwards a validated inquiry to Resend or an HTTPS webhook if configured. */
export async function relayInquiryNotification(
  payload: RelayInquiryPayload,
): Promise<InquiryDeliveryMode> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim();
  const fromEmail = process.env.CONTACT_FROM_EMAIL?.trim() || 'Open City 3D <onboarding@resend.dev>';

  if (resendKey && toEmail) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: payload.email,
          subject: `[Open City 3D] Inquiry from ${payload.name}`,
          text: `Ticket: ${payload.id}\nFrom: ${payload.name} <${payload.email}>\nTime: ${payload.createdAt}\n\n${payload.message}`,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) return 'email-relayed';
    } catch {
      // Fall back cleanly to SQLite persistence
    }
  }

  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  if (webhookUrl && webhookUrl.startsWith('https://')) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'open_city_inquiry',
          ...payload,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) return 'webhook-relayed';
    } catch {
      // Fall back cleanly to SQLite persistence
    }
  }

  return 'database-stored';
}
