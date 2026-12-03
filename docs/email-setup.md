# Email setup (Resend + Supabase)

Hostwell sends two kinds of email:

| Email | Sent by | Configure in |
|---|---|---|
| Sign-up confirmation, password reset, email change | **Supabase Auth**, through Resend SMTP | Supabase dashboard |
| App notifications (host feedback to the team) | **The app**, through the Resend API | Vercel env vars |

## 1. Resend

1. In Resend, make sure the sending domain is **verified** (currently `frameflow.no`; switch to the Hostwell domain later).
2. Create an **API key** with *Sending access* — e.g. "Hostwell". You'll use it twice below.

## 2. Supabase → custom SMTP

Supabase dashboard → **Authentication → Emails → SMTP Settings** → *Enable custom SMTP*:

| Field | Value |
|---|---|
| Sender email | `hostwell@frameflow.no` (any address on the verified domain) |
| Sender name | `Hostwell` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | the Resend API key |

Then **Authentication → Rate Limits**: raise *Rate limit for sending emails* (e.g. 100/hour).

## 3. Supabase → email templates

**Authentication → Emails → Templates**. For each, paste the subject and the HTML from `supabase/templates/`:

| Template | Subject | File |
|---|---|---|
| Confirm signup | `Bekreft e-postadressen din – Hostwell` | `confirmation.html` |
| Reset password | `Lag nytt passord – Hostwell` | `recovery.html` |
| Change email address | `Bekreft ny e-postadresse – Hostwell` | `email_change.html` |

The logo is loaded from `{{ .SiteURL }}/email/hostwell-logo.png`, so it follows the Site URL below.

## 4. Supabase → URL configuration

**Authentication → URL Configuration**:

- **Site URL**: `https://cabin-app-lovat.vercel.app` (change to the Hostwell domain later)
- **Redirect URLs**: `https://cabin-app-lovat.vercel.app/**` and `http://localhost:3000/**`

## 5. Vercel env vars (app notifications)

Project → Settings → Environment Variables (Production):

- `RESEND_API_KEY` = the Resend API key
- `EMAIL_FROM` = `Hostwell <hostwell@frameflow.no>`

Redeploy afterwards. Until these are set, host feedback is still saved in the
`host_feedback` table — it just isn't emailed.

## When the Hostwell domain is ready

1. Verify it in Resend; change the Supabase sender and `EMAIL_FROM` to it.
2. Update Site URL + Redirect URLs in Supabase and `NEXT_PUBLIC_SITE_URL` in Vercel.
3. Update `brand.contactEmail` in `src/lib/brand.ts`.
