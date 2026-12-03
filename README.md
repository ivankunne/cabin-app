# Hostwell

Guest-experience and property-knowledge platform for independent holiday-rental hosts. Hosts build a guide once; guests open it from a link or QR code (no app, no account) and can ask questions that are answered from the host's approved knowledge.

> Brand: **Hostwell** — "Hospitality, made effortless." Name, tagline and copy live in `src/lib/brand.ts`; colours, type and radii in `src/styles/tokens.css`; photography in `src/assets/photos` (credits in `docs/image-credits.md`).

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind v4 + shadcn/ui · Supabase (Postgres, Auth, Storage, RLS) · AI SDK 7 via Vercel AI Gateway · Vitest · Vercel.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in keys, see below
npm run dev
```

### Environment

| Variable | Where it comes from |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → API keys (publishable) |
| `SUPABASE_SECRET_KEY` | Supabase → API keys (secret). **Server-only**, bypasses RLS |
| `AI_GATEWAY_API_KEY` | Vercel → AI Gateway (not needed on Vercel, which uses OIDC) |
| `AI_MODEL_ASSISTANT`, `AI_MODEL_EXTRACTION` | Optional model overrides (`provider/model`) |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for share links and QR codes |
| `RATE_LIMIT_SALT` | Any random string; used to hash guest IPs for rate limiting |
| `DEEPL_API_KEY` | DeepL API key (free tier is fine). Translates host content to English on save |

The guest assistant is built in (no AI service). Without a DeepL key, guests simply see the original Norwegian text.

### Database

Migrations live in `supabase/migrations`. Apply them with the Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref olgjqlqvmgnkrussgwuj
npm run db:push     # applies migrations
npm run db:types    # regenerates src/lib/supabase/database.types.ts
```

(Alternatively paste the migration SQL into the Supabase SQL editor.)

In Supabase → Authentication → URL configuration, set the Site URL and add `http://localhost:3000/**` plus your deployed origins to Redirect URLs (used by email confirmation and password reset).

## Scripts

`npm run check` runs typecheck, lint and tests. `npm run build` for a production build.

## Architecture

Modular monolith.

```
src/app             routes: marketing (/), auth, host app (/app), guest guide (/stay/[slug]), API
src/components      ui (shadcn), guest, knowledge, onboarding, properties, insights, app-shell
src/lib/actions     server actions (validated with zod, re-authorised every call)
src/lib/data        server-only reads (DAL), guest guide cache
src/lib/domain      pure domain logic (categories, readiness, slugs, guide shape)
src/lib/ai          model config, prompts, structured-output schemas
src/styles/tokens.css  design tokens: single source of truth
supabase/migrations SQL schema, RLS, storage policies
tests/db            migration + RLS tests on real Postgres (PGlite)
```

### Data model

`organizations` → `organization_members` (owner/admin/member) → `properties` → `knowledge_items`, `property_photos`, and guest signals (`guest_questions`, `guest_feedback`, `guest_events`). Every user gets an organisation at sign-up, so multi-property and teams work without migration.

**Knowledge** is the single source of truth for both the guide and the assistant. Each item has a `status` (`suggested` = AI, awaiting review · `draft` · `published`) and a `visibility` (`guest` · `private`). The `operations` category is always private (enforced in the database). Fixed-shape facts (times, Wi-Fi, contact) are columns on `properties`.

### Security

- RLS on every table, scoped by organisation membership. The `anon` role has **no** table privileges.
- Guests read only through `get_guest_guide(slug)`, which returns published, guest-visible data. The assistant's context is built from that same function, so private notes can never reach the model — prompt injection has nothing to leak.
- Guest writes (questions, feedback, events) go through server routes with validation and rate limiting; IPs are only stored as salted hashes.
- Guide URLs carry a random suffix (unguessable) and are `noindex`.

### Translation

Host content is translated to English **once, when it is saved** (DeepL), and stored in `knowledge_translations` / `property_translations` with a hash of the source text. The guide function only serves translations whose hash matches the current text, so guests never see an outdated translation. Hosts can correct the English in the editor. Guest questions are never sent to the translator.

### Caching

The public guide is cached with `use cache` and tagged per property; every host mutation calls `updateTag`, so guests see edits immediately while the page stays fast.

## Roadmap (not built yet)

Team invites & roles UI · subscriptions (Stripe, attach to `organizations`) · knowledge version history · multilingual content · stay-specific links · operational checklists · booking-platform integrations · embeddings-based retrieval when guides outgrow full-context prompting.
