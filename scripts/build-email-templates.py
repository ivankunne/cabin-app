"""
Builds the Supabase auth email templates in supabase/templates/.

    python3 scripts/build-email-templates.py

Email clients support only a small slice of HTML/CSS, so these use tables,
inline styles and web-safe font fallbacks (DM Serif Display → Georgia,
Manrope → system sans). Images load from {{ .SiteURL }}/email/…, so they
follow the Site URL configured in Supabase.
"""
from pathlib import Path

FOREST, PAPER, CARD, LINE = "#263d35", "#f7f5ef", "#fdfcf9", "#e4dfd4"
SAGE, TERRA, MUTED, SUBTLE, SOFT = "#899b84", "#8a5039", "#4d5a54", "#56625c", "#e8ede5"
SERIF = "'DM Serif Display',Georgia,'Times New Roman',serif"
SANS = "Manrope,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"
CONTACT = "ivan@frameflow.no"


def p(text: str) -> str:
    return f'<p style="margin:0 0 14px;font-family:{SANS};font-size:16px;line-height:1.65;color:{MUTED};">{text}</p>'


def steps(items: list[str]) -> str:
    rows = "".join(
        f"""<tr>
          <td valign="top" style="padding:6px 14px 6px 0;font-family:{SERIF};font-size:22px;line-height:1.1;color:{TERRA};">{i}</td>
          <td valign="top" style="padding:8px 0;font-family:{SANS};font-size:15px;line-height:1.5;color:{MUTED};">{text}</td>
        </tr>"""
        for i, text in enumerate(items, 1)
    )
    return f"""<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;background:{SOFT};border-radius:14px;width:100%;">
      <tr><td style="padding:16px 20px;">
        <p style="margin:0 0 4px;font-family:{SANS};font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:{SUBTLE};">Slik kommer du i gang</p>
        <table role="presentation" cellpadding="0" cellspacing="0">{rows}</table>
      </td></tr>
    </table>"""


def page(*, title: str, preheader: str, heading: str, body: str, button: str, footer: str, header_image: bool) -> str:
    image = (
        f"""<tr><td style="padding:0;">
          <img src="{{{{ .SiteURL }}}}/email/header.jpg" width="560" alt="Hytter med torvtak over en fjord"
               style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:20px 20px 0 0;">
        </td></tr>"""
        if header_image
        else ""
    )
    return f"""<!doctype html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>{title}</title>
<style>
  @media (max-width: 600px) {{
    .content {{ padding: 28px 22px !important; }}
    .heading {{ font-size: 26px !important; }}
  }}
</style>
</head>
<body style="margin:0;padding:0;background:{PAPER};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">{preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{PAPER};">
  <tr><td align="center" style="padding:36px 12px 40px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 6px 24px;">
        <img src="{{{{ .SiteURL }}}}/email/hostwell-logo.png" width="180" height="40" alt="Hostwell" style="display:block;border:0;">
      </td></tr>
      <tr><td style="background:{CARD};border:1px solid {LINE};border-radius:20px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          {image}
          <tr><td class="content" style="padding:36px 36px 32px;">
            <h1 class="heading" style="margin:0 0 14px;font-family:{SERIF};font-weight:400;font-size:30px;line-height:1.15;color:{FOREST};">{heading}</h1>
            <div style="width:48px;height:2px;background:{SAGE};margin:0 0 20px;line-height:2px;font-size:0;">&nbsp;</div>
            {body}
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 6px;">
              <tr><td style="border-radius:999px;background:{FOREST};">
                <a href="{{{{ .ConfirmationURL }}}}" style="display:inline-block;padding:15px 30px;font-family:{SANS};font-size:16px;font-weight:600;color:{PAPER};text-decoration:none;border-radius:999px;">{button}&nbsp;&rarr;</a>
              </td></tr>
            </table>
            <p style="margin:22px 0 0;font-family:{SANS};font-size:13px;line-height:1.6;color:{SUBTLE};">
              Virker ikke knappen? Kopier denne lenken inn i nettleseren:<br>
              <a href="{{{{ .ConfirmationURL }}}}" style="color:{FOREST};word-break:break-all;">{{{{ .ConfirmationURL }}}}</a>
            </p>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:24px 6px 0;font-family:{SANS};font-size:13px;line-height:1.6;color:{SUBTLE};">
        {footer}
        <p style="margin:16px 0 0;font-family:{SERIF};font-style:italic;font-size:17px;color:{TERRA};">Gjestfrihet, gjort enkelt.</p>
        <p style="margin:4px 0 0;">Hostwell · <a href="mailto:{CONTACT}" style="color:{SUBTLE};">{CONTACT}</a></p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>
"""


TEMPLATES = {
    "confirmation.html": page(
        title="Bekreft e-postadressen din",
        preheader="Ett klikk, så er du i gang med guiden til stedet ditt.",
        heading="Velkommen til Hostwell",
        body=p("Så hyggelig at du vil prøve Hostwell! Bekreft e-postadressen din, så kan du lage den første guiden til stedet ditt.")
        + steps(
            [
                "Gi stedet et navn – det tar ti sekunder.",
                "Lim inn velkomstbrevet eller husmanualen du allerede har.",
                "Se over, publiser, og del lenken eller QR-koden med gjestene.",
            ]
        ),
        button="Bekreft e-postadressen",
        footer="Du får denne e-posten fordi {{ .Email }} ble registrert hos Hostwell. Var det ikke deg, kan du trygt se bort fra den.",
        header_image=True,
    ),
    "recovery.html": page(
        title="Lag nytt passord",
        preheader="Lenken er gyldig en kort stund.",
        heading="Lag et nytt passord",
        body=p("Vi fikk en forespørsel om å tilbakestille passordet for <strong style=\"color:#1f2e28;\">{{ .Email }}</strong>.")
        + p("Klikk på knappen for å velge et nytt. Lenken virker bare en kort stund."),
        button="Velg nytt passord",
        footer="Ba du ikke om dette? Da kan du trygt se bort fra e-posten – passordet ditt er uendret.",
        header_image=False,
    ),
    "email_change.html": page(
        title="Bekreft ny e-postadresse",
        preheader="Bekreft endringen av e-postadressen på Hostwell-kontoen din.",
        heading="Bekreft ny e-postadresse",
        body=p(
            "Du har bedt om å endre e-postadressen på Hostwell-kontoen din fra "
            "<strong style=\"color:#1f2e28;\">{{ .Email }}</strong> til <strong style=\"color:#1f2e28;\">{{ .NewEmail }}</strong>."
        )
        + p("Klikk på knappen for å bekrefte endringen."),
        button="Bekreft endringen",
        footer=f"Var det ikke deg? Ikke klikk på lenken, og skriv til {CONTACT}.",
        header_image=False,
    ),
}

out = Path(__file__).resolve().parent.parent / "supabase" / "templates"
for name, html in TEMPLATES.items():
    (out / name).write_text(html, encoding="utf-8")
    print(f"wrote supabase/templates/{name}")
