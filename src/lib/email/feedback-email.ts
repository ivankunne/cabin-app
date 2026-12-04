/** Branded HTML for the "Gi tilbakemelding" notification to the team. */
import { EMAIL, emailDetails, emailLayout, emailQuote, escapeHtml } from "./layout";

export type FeedbackEmailInput = {
  siteUrl: string;
  message: string;
  fromName: string;
  fromEmail: string | null;
  page: string | null;
  sentAt?: Date;
};

export function feedbackEmail({ siteUrl, message, fromName, fromEmail, page, sentAt = new Date() }: FeedbackEmailInput) {
  const when = new Intl.DateTimeFormat("nb-NO", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Oslo" }).format(
    sentAt,
  );
  const subject = `Tilbakemelding fra ${fromName}`;
  const link = (href: string, label: string) =>
    `<a href="${escapeHtml(href)}" style="color:${EMAIL.forest};">${escapeHtml(label)}</a>`;

  const html = emailLayout({
    siteUrl,
    eyebrow: "Gi tilbakemelding",
    heading: `Ny tilbakemelding fra ${fromName}`,
    preheader: message.slice(0, 120),
    content:
      emailQuote(escapeHtml(message)) +
      emailDetails([
        ["Fra", `${escapeHtml(fromName)}${fromEmail ? ` · ${link(`mailto:${fromEmail}`, fromEmail)}` : ""}`],
        ...(page ? [["Side", link(`${siteUrl}${page}`, page)] as [string, string]] : []),
        ["Sendt", escapeHtml(when)],
      ]),
    cta: fromEmail ? { href: `mailto:${fromEmail}?subject=${encodeURIComponent(`Sv: ${subject}`)}`, label: `Svar ${fromName}` } : undefined,
    footer: "Sendt fra «Gi tilbakemelding» i Hostwell. Svarer du på denne e-posten, går svaret rett til verten.",
  });

  const text = `${subject}\n\n${message}\n\nFra: ${fromName}${fromEmail ? ` <${fromEmail}>` : ""}\nSide: ${page ?? "ukjent"}\nSendt: ${when}`;
  return { subject, html, text };
}
