/**
 * Branded HTML for the "Gi tilbakemelding" notification to the team.
 * Self-contained (no imports) so it can also be rendered from scripts.
 * Everything the host typed is HTML-escaped.
 */

const FOREST = "#263d35";
const PAPER = "#f7f5ef";
const CARD = "#fdfcf9";
const LINE = "#e4dfd4";
const SAGE = "#899b84";
const SOFT = "#e8ede5";
const TERRA = "#8a5039";
const INK = "#1f2e28";
const SUBTLE = "#56625c";
const SERIF = "'DM Serif Display',Georgia,'Times New Roman',serif";
const SANS = "Manrope,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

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
  const pageUrl = page ? `${siteUrl}${page}` : null;
  const subject = `Tilbakemelding fra ${fromName}`;

  const row = (label: string, value: string) => `
    <tr>
      <td style="padding:6px 16px 6px 0;font-family:${SANS};font-size:13px;color:${SUBTLE};white-space:nowrap;vertical-align:top;">${label}</td>
      <td style="padding:6px 0;font-family:${SANS};font-size:14px;color:${INK};word-break:break-word;">${value}</td>
    </tr>`;

  const html = `<!doctype html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escape(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escape(message.slice(0, 120))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
  <tr><td align="center" style="padding:36px 12px 40px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 6px 24px;">
        <img src="${siteUrl}/email/hostwell-logo.png" width="180" height="40" alt="Hostwell" style="display:block;border:0;">
      </td></tr>
      <tr><td style="background:${CARD};border:1px solid ${LINE};border-radius:20px;padding:32px 32px 28px;">
        <p style="margin:0 0 6px;font-family:${SANS};font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:${SUBTLE};">Gi tilbakemelding</p>
        <h1 style="margin:0 0 14px;font-family:${SERIF};font-weight:400;font-size:28px;line-height:1.15;color:${FOREST};">Ny tilbakemelding fra ${escape(fromName)}</h1>
        <div style="width:48px;height:2px;background:${SAGE};margin:0 0 22px;line-height:2px;font-size:0;">&nbsp;</div>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SOFT};border-radius:14px;">
          <tr><td style="padding:20px 22px;border-left:3px solid ${SAGE};border-radius:14px;">
            <p style="margin:0;font-family:${SANS};font-size:16px;line-height:1.65;color:${INK};white-space:pre-wrap;">${escape(message)}</p>
          </td></tr>
        </table>

        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 0;">
          ${row("Fra", `${escape(fromName)}${fromEmail ? ` · <a href="mailto:${escape(fromEmail)}" style="color:${FOREST};">${escape(fromEmail)}</a>` : ""}`)}
          ${pageUrl ? row("Side", `<a href="${escape(pageUrl)}" style="color:${FOREST};">${escape(page!)}</a>`) : ""}
          ${row("Sendt", escape(when))}
        </table>

        ${
          fromEmail
            ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 0;">
          <tr><td style="border-radius:999px;background:${FOREST};">
            <a href="mailto:${escape(fromEmail)}?subject=${encodeURIComponent(`Sv: ${subject}`)}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:15px;font-weight:600;color:${PAPER};text-decoration:none;border-radius:999px;">Svar ${escape(fromName)}&nbsp;&rarr;</a>
          </td></tr>
        </table>`
            : ""
        }
      </td></tr>
      <tr><td style="padding:22px 6px 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${SUBTLE};">
        Sendt fra «Gi tilbakemelding» i Hostwell. Svarer du på denne e-posten, går svaret rett til verten.
        <p style="margin:14px 0 0;font-family:${SERIF};font-style:italic;font-size:16px;color:${TERRA};">Gjestfrihet, gjort enkelt.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = `${subject}\n\n${message}\n\nFra: ${fromName}${fromEmail ? ` <${fromEmail}>` : ""}\nSide: ${page ?? "ukjent"}\nSendt: ${when}`;
  return { subject, html, text };
}
