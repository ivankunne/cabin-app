import "server-only";

/**
 * Minimal Resend client for app notifications (auth emails are sent by
 * Supabase via Resend SMTP). Silently disabled until RESEND_API_KEY and
 * EMAIL_FROM are set, so nothing breaks before email is configured.
 */
export function emailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(input: { to: string; subject: string; text: string; html?: string; replyTo?: string }) {
  if (!emailEnabled()) return { sent: false as const };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [input.to],
      subject: input.subject,
      text: input.text,
      ...(input.html && { html: input.html }),
      ...(input.replyTo && { reply_to: input.replyTo }),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return { sent: true as const };
}
