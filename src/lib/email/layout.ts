/**
 * Shared branded layout for app emails (feedback, alerts). Self-contained —
 * no imports — so it can also be rendered from scripts. Callers must escape
 * any user-provided text with `escapeHtml` before passing it in.
 */

export const EMAIL = {
  forest: "#263d35",
  paper: "#f7f5ef",
  card: "#fdfcf9",
  line: "#e4dfd4",
  sage: "#899b84",
  soft: "#e8ede5",
  terra: "#8a5039",
  ink: "#1f2e28",
  muted: "#4d5a54",
  subtle: "#56625c",
  serif: "'DM Serif Display',Georgia,'Times New Roman',serif",
  sans: "Manrope,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif",
} as const;

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

export function emailParagraph(html: string): string {
  return `<p style="margin:0 0 14px;font-family:${EMAIL.sans};font-size:16px;line-height:1.65;color:${EMAIL.muted};">${html}</p>`;
}

/** A soft-sage quote card for text someone else wrote (already escaped). */
export function emailQuote(escapedText: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${EMAIL.soft};border-radius:14px;">
    <tr><td style="padding:20px 22px;border-left:3px solid ${EMAIL.sage};border-radius:14px;">
      <p style="margin:0;font-family:${EMAIL.sans};font-size:16px;line-height:1.65;color:${EMAIL.ink};white-space:pre-wrap;">${escapedText}</p>
    </td></tr>
  </table>`;
}

/** Label/value rows (values already escaped / safe HTML). */
export function emailDetails(rows: [label: string, valueHtml: string][]): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 0;">${rows
    .map(
      ([label, value]) => `<tr>
      <td style="padding:6px 16px 6px 0;font-family:${EMAIL.sans};font-size:13px;color:${EMAIL.subtle};white-space:nowrap;vertical-align:top;">${label}</td>
      <td style="padding:6px 0;font-family:${EMAIL.sans};font-size:14px;color:${EMAIL.ink};word-break:break-word;">${value}</td>
    </tr>`,
    )
    .join("")}</table>`;
}

export function emailImage(src: string, alt: string): string {
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="496" style="display:block;width:100%;max-width:496px;height:auto;border:0;border-radius:14px;margin:20px 0 0;">`;
}

export function emailLayout({
  siteUrl,
  eyebrow,
  heading,
  preheader,
  content,
  cta,
  footer,
}: {
  siteUrl: string;
  eyebrow: string;
  /** Plain text — escaped here. */
  heading: string;
  preheader: string;
  /** Safe HTML built with the helpers above. */
  content: string;
  cta?: { href: string; label: string };
  /** Safe HTML. */
  footer: string;
}): string {
  const { forest, paper, card, line, sage, terra, subtle, serif, sans } = EMAIL;
  return `<!doctype html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:${paper};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paper};">
  <tr><td align="center" style="padding:36px 12px 40px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 6px 24px;">
        <img src="${siteUrl}/email/hostwell-logo.png" width="180" height="40" alt="Hostwell" style="display:block;border:0;">
      </td></tr>
      <tr><td style="background:${card};border:1px solid ${line};border-radius:20px;padding:32px 32px 28px;">
        <p style="margin:0 0 6px;font-family:${sans};font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:${subtle};">${escapeHtml(eyebrow)}</p>
        <h1 style="margin:0 0 14px;font-family:${serif};font-weight:400;font-size:28px;line-height:1.15;color:${forest};">${escapeHtml(heading)}</h1>
        <div style="width:48px;height:2px;background:${sage};margin:0 0 22px;line-height:2px;font-size:0;">&nbsp;</div>
        ${content}
        ${
          cta
            ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 0;">
          <tr><td style="border-radius:999px;background:${forest};">
            <a href="${escapeHtml(cta.href)}" style="display:inline-block;padding:13px 26px;font-family:${sans};font-size:15px;font-weight:600;color:${paper};text-decoration:none;border-radius:999px;">${escapeHtml(cta.label)}&nbsp;&rarr;</a>
          </td></tr>
        </table>`
            : ""
        }
      </td></tr>
      <tr><td style="padding:22px 6px 0;font-family:${sans};font-size:13px;line-height:1.6;color:${subtle};">
        ${footer}
        <p style="margin:14px 0 0;font-family:${serif};font-style:italic;font-size:16px;color:${terra};">Gjestfrihet, gjort enkelt.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}
