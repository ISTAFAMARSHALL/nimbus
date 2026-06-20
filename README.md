# Nimbus TV — IPTV Reseller & Streaming Platform

A full-stack IPTV reseller business platform built with **Next.js 16**, **Supabase**, **Wave**, **Resend**, and **Puppeteer**. It handles the entire customer journey — sign-up, plan selection, automated invoicing, payment detection, line provisioning, renewals, and a self-service customer portal — plus a GitHub-OAuth–protected admin dashboard.

It also ships with a built-in **demo mode** that runs the whole app on mock data with **no backend and no API keys**, so a fresh clone is instantly clickable.

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20DB-3ecf8e?style=flat-square&logo=supabase)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

---

## Table of contents

1. [What it does](#what-it-does)
2. [Tech stack](#tech-stack)
3. [How it works (order lifecycle)](#how-it-works-order-lifecycle)
4. [Quick start — clickable demo (no keys)](#quick-start--clickable-demo-no-keys)
5. [Full setup (production)](#full-setup-production)
   - [Prerequisites](#0-prerequisites)
   - [1. Clone & install](#1-clone--install)
   - [2. Supabase (auth + database)](#2-supabase-auth--database)
   - [3. Wave (invoicing & payments)](#3-wave-invoicing--payments)
   - [4. Resend (transactional email)](#4-resend-transactional-email)
   - [5. Reseller panel (line provisioning)](#5-reseller-panel-line-provisioning)
   - [6. Environment variables](#6-environment-variables)
   - [7. Run locally](#7-run-locally)
6. [Deploy to Vercel](#deploy-to-vercel)
7. [Admin access](#admin-access)
8. [Plans catalog](#plans-catalog)
9. [Project structure](#project-structure)
10. [Demo mode](#demo-mode)
11. [Notes & known limitations](#notes--known-limitations)
12. [Scripts](#scripts)
13. [License](#license)

---

## What it does

| Capability | Details |
|---|---|
| **Customer auth** | Supabase email/password sign-up & sign-in |
| **Plan selection** | Monthly / Quarterly / Annual toggle across Solo, Standard, Family, Premium, and Max tiers (13 plans) |
| **Free trials** | 24-hour trial, auto-provisioned instantly via the reseller panel (1 per account) |
| **Invoicing** | Wave invoice created automatically and emailed to the customer for paid plans |
| **Payment detection** | Portal fast-path on return **plus** a 5-minute cron sweep as a fallback |
| **Line provisioning** | Puppeteer automates the reseller panel to create/extend IPTV credentials |
| **Admin dashboard** | GitHub-OAuth–protected view of all orders with Check Payment / Activate actions |
| **Customer portal** | Self-service view of active subscriptions with credentials, expiry, and renewal |
| **Renewals** | Daily cron sends Wave renewal invoices 7 and 2 days before expiry |
| **Webhook** | Wave payment webhook extends the line and emails new credentials on renewal |
| **Email** | Transactional email via Resend for trials, invoices, activations, and renewals |
| **Demo mode** | Entire app runs on mock data with zero keys/backend/network |

---

## Tech stack

- **Next.js 16.2.6** (App Router, Turbopack) + **React 19.2.4** — `"type": "module"` (ESM)
- **Supabase** — Auth (email/password + GitHub OAuth) and Postgres
- **Wave** — Invoicing & payment tracking via the public **GraphQL API** + HMAC-signed webhooks
- **Resend** — Transactional email (raw REST, no SDK)
- **Puppeteer-core + @sparticuz/chromium** — Headless-Chromium automation of the reseller panel
- **Vercel** — Hosting, serverless functions, and cron jobs
- **Geist / Geist Mono** — Typography (`next/font/google`)
- **Tailwind CSS v4** (via `@tailwindcss/postcss`) + inline styles

> Per `AGENTS.md`, this Next.js version may differ from older docs — check `node_modules/next/dist/docs/` before changing framework-level code.

---

## How it works (order lifecycle)

```
Customer signs up (Supabase email/password)
          │
          ▼
Selects a plan on /plans  ──►  POST /api/orders/request
          │
          ├─ Free trial? ─► Puppeteer provisions a 24h line ─► email credentials ─► done
          │
          └─ Paid plan?  ─► Wave invoice created & emailed (status: invoiced)
                                   │
                          Customer pays the Wave invoice
                                   │
                ┌──────────────────┴──────────────────┐
                │ (fast path)                          │ (fallback)
   Portal calls /api/orders/activate-if-paid   Cron sweeps every 5 min
                │                                      │ /api/cron/activate-paid-orders
                └──────────────────┬──────────────────┘
                                   ▼
                 Puppeteer creates the reseller line
                 → insert subscription → mark order active
                 → email streaming credentials (Resend)

   (admin can also manually activate via /admin → POST /api/admin/activate)

Renewals:
  Daily cron (13:00 UTC) /api/cron/renewal-invoices
    → sends Wave renewal invoices 7 days and 2 days before expiry
  Customer pays → Wave webhook /api/webhooks/wave
    → Puppeteer extends the line → email new credentials
```

---

## Quick start — clickable demo (no keys)

Want to explore the whole app — sign-up, plans, customer portal, and admin dashboard — without provisioning anything? Run it in **demo mode**, where every integration is short-circuited to believable mock data over no network.

```bash
git clone <your-repo-url> nimbus-tv
cd nimbus-tv
npm install
npm run dev
```

Open **http://localhost:3000**. With no `.env.local`, demo mode auto-enables (it turns on whenever the Supabase keys are absent). To make it explicit instead:

```bash
cp .env.demo.example .env.local   # sets NEXT_PUBLIC_DEMO_MODE=true
npm run dev
```

In demo mode:

- **Sign up** at `/signup` with any email/password → lands in the plan picker.
- **Pick a plan or the free trial** → the order-confirmation flow runs (no real invoice).
- **Customer portal** (`/portal`) → sign in with any email/password to see a sample active subscription with streaming credentials.
- **Admin** (`/admin`) → “Continue with GitHub” opens a populated orders table with working **Check Payment** / **Activate** actions.

Nothing leaves your machine. Flip the flag off (with real keys) and it’s byte-for-byte the production app.

---

## Full setup (production)

Running the real app means wiring up **four external services** (Supabase, Wave, Resend, and an IPTV reseller panel) and deploying to Vercel for the cron jobs. Work through the steps in order.

### 0. Prerequisites

- **Node.js 20+** and npm
- Accounts for: **Supabase**, **Wave** (waveapps.com), **Resend** (resend.com)
- A **reseller IPTV panel** account on **thexpanel.xyz** (the panel URL is hardcoded in `lib/reseller.js`)
- A **Vercel** account — **Vercel Pro** is required for cron jobs
- For local line-provisioning on macOS: **Google Chrome** installed at `/Applications/Google Chrome.app` (see [Reseller panel](#5-reseller-panel-line-provisioning))

### 1. Clone & install

```bash
git clone <your-repo-url> nimbus-tv
cd nimbus-tv
npm install
cp .env.local.example .env.local   # you'll fill this in across the next steps
```

> Keep both `NEXT_PUBLIC_SUPABASE_URL` **and** `NEXT_PUBLIC_SUPABASE_ANON_KEY` set in real mode — if **either** is missing the app silently falls back to demo mode instead of erroring.

### 2. Supabase (auth + database)

Supabase provides both authentication and the Postgres datastore.

**a. Create the project & copy keys**

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Project API keys → anon / public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Secret keys → service_role → Reveal** → `SUPABASE_SECRET_KEY` *(server-only — never expose to the browser)*

**b. Create the database schema**

> ⚠️ The SQL files in `supabase/` (`orders-schema.sql`, `subscriptions-schema.sql`) are a starting point but are **incomplete** for the runtime: they reference a trigger function that isn’t defined, omit several columns the code reads/writes (`wave_invoice_id`, `wave_invoice_url`, `paid_at`, `reseller_line_id`), and don’t include the `renewal_invoices` table. **Run the complete script below** in the Supabase **SQL Editor** instead — it’s the authoritative schema.

```sql
-- ── Trigger helper (referenced by both tables; not in the repo's SQL files) ──
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ── orders ──────────────────────────────────────────────────────────────────
create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  user_email       text not null,
  user_name        text,
  plan_id          text not null,
  plan_name        text not null,
  plan_term        text not null,
  connections      int  not null,
  price            numeric not null,
  status           text not null default 'pending',   -- pending → invoiced → paid → active (or cancelled)
  wave_invoice_id  text,
  wave_invoice_url text,
  paid_at          timestamptz,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);
alter table public.orders enable row level security;
create policy "orders_select_own" on public.orders for select using (auth.uid() = user_id);
create policy "orders_insert_own" on public.orders for insert with check (auth.uid() = user_id);
create trigger on_order_updated before update on public.orders
  for each row execute function public.handle_updated_at();

-- ── subscriptions ───────────────────────────────────────────────────────────
create table if not exists public.subscriptions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  plan_name        text not null,
  plan_term        text not null,
  connections      int  not null,
  status           text not null default 'active',    -- active | trial | expired | suspended
  start_date       date not null default current_date,
  end_date         date,
  iptv_server_url  text,
  iptv_username    text,
  iptv_password    text,
  reseller_line_id text,                              -- panel line id used to renew/extend
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);
alter table public.subscriptions enable row level security;
create policy "subs_select_own" on public.subscriptions for select using (auth.uid() = user_id);
create trigger on_subscription_updated before update on public.subscriptions
  for each row execute function public.handle_updated_at();

-- ── renewal_invoices (audit log for the renewal cron + webhook) ─────────────
create table if not exists public.renewal_invoices (
  id                 uuid primary key default gen_random_uuid(),
  subscription_id    uuid references public.subscriptions(id) on delete cascade,
  user_id            uuid references auth.users(id) on delete cascade,
  wave_invoice_id    text,
  wave_invoice_url   text,
  days_before_expiry int,
  status             text default 'sent',             -- sent → paid
  sent_at            timestamptz default now(),
  paid_at            timestamptz
);
alter table public.renewal_invoices enable row level security;
-- Written only by the service-role key (cron/webhook); no public RLS policies needed.
```

All admin/server writes use the **service-role** (`SUPABASE_SECRET_KEY`) client, which bypasses RLS. The browser only ever reads the user’s own rows under the SELECT policies above.

**c. Configure customer auth (email/password)**

- In **Authentication → Providers**, ensure **Email** is enabled.
- Decide whether to **require email confirmation** (Authentication → settings):
  - Confirmation **off** → signup returns a session and redirects straight to `/plans`.
  - Confirmation **on** → signup shows a “check your inbox” screen; the user confirms via Supabase’s link, then continues.
- In **Authentication → URL Configuration → Redirect URLs**, allowlist:
  - `http://localhost:3000/**` (local)
  - `https://<your-domain>/**` (production)

**d. Configure admin auth (GitHub OAuth)**

The admin dashboard at `/admin` is gated by GitHub OAuth via Supabase.

1. Create a **GitHub OAuth App** (GitHub → Settings → Developer settings → OAuth Apps). Set the **Authorization callback URL** to your Supabase callback: `https://<your-project-ref>.supabase.co/auth/v1/callback`.
2. In Supabase **Authentication → Providers → GitHub**, enable it and paste the GitHub Client ID/Secret.
3. Add `https://<your-domain>/admin` (and `http://localhost:3000/admin`) to the Supabase redirect allowlist.
4. Set `ADMIN_EMAIL` and `NEXT_PUBLIC_ADMIN_EMAIL` to the **email of the GitHub account** that will administer the panel — **the two must be identical**. The admin’s GitHub email must be public/verified so Supabase surfaces it, or the gate rejects the login.

### 3. Wave (invoicing & payments)

Wave bills paid plans through its **GraphQL API** (`https://gql.waveapps.com/graphql/public`) and notifies you of payments via a webhook.

**The runtime only needs three values** to create and read invoices:

| Var | What it is |
|---|---|
| `WAVE_FULL_ACCESS_TOKEN` | Bearer token on every Wave GraphQL call |
| `WAVE_BUSINESS_ID` | The Wave business invoices are created under |
| `WAVE_PRODUCT_ID` | The product/service used as each invoice’s line item |

**Steps:**

1. Create a Wave account and a **business**. Note its **Business ID** → `WAVE_BUSINESS_ID`.
2. Under **Products & Services**, create a product (it’s the billed line item). Note its ID → `WAVE_PRODUCT_ID`.
3. Get a **full-access API token** for the business → `WAVE_FULL_ACCESS_TOKEN`. `createWaveInvoice()` throws `Missing Wave env vars` if any of the three are absent.
4. **Webhook:** register a payment webhook in Wave (**Settings → Webhooks**) pointing at `https://<your-domain>/api/webhooks/wave`, and copy its **signing secret** → `WAVE_WEBHOOK_SECRET`.
   - The route verifies an **HMAC-SHA256** digest of the raw body from the `x-wave-signature` header.
   - **Set this secret.** If it’s unset, signature verification is **skipped** and anyone could POST a fake “paid” event to trigger provisioning.
5. **OAuth (optional):** `WAVE_CLIENT_ID` / `WAVE_CLIENT_SECRET` and the `/auth/callback` helper exist to mint a token via OAuth, but there’s a **redirect-route mismatch** (see [Notes](#notes--known-limitations)) and no token refresh. The simplest reliable path is to set the three GraphQL values above directly.

How invoices flow: `createWaveInvoice()` finds-or-creates the Wave customer by email, creates an invoice (`SAVED`) against `WAVE_PRODUCT_ID`, approves it, and emails it. It’s called from `/api/orders/request` (paid plans) and `/api/cron/renewal-invoices` (renewals). Payment is detected by the webhook, the 5-minute cron, the portal fast-path, or the admin **Check Payment** button.

### 4. Resend (transactional email)

All outbound email is sent via raw `POST https://api.resend.com/emails` (no SDK).

1. Create an account at [resend.com](https://resend.com) → **API Keys → Create API Key** → `RESEND_API_KEY` (starts with `re_`).
2. **(Recommended)** Verify a sending domain (**Domains**) and set `RESEND_FROM_EMAIL` (e.g. `orders@yourdomain.com`). If unset, email still sends from the shared sandbox sender `onboarding@resend.dev` (rate/deliverability-limited — testing only).
3. Set `ADMIN_EMAIL` (receives the **free-trial-request** notification) and optionally `ADMIN_NOTIFY_EMAIL` (receives **new-order** and **trial-activated** notifications; falls back to `ADMIN_EMAIL`).
4. Set `NEXT_PUBLIC_SITE_URL` so links inside the emails (`/portal`, `/setup`, `/plans`, …) resolve correctly.

> Emails sent: trial request (→ admin), trial activated (→ customer + admin), new order (→ admin, with invoice link), service active / credentials (→ customer, from every activation path), and subscription renewed (→ customer, from the webhook). Email failures are non-fatal and do **not** roll back the order/subscription.

### 5. Reseller panel (line provisioning)

`lib/reseller.js` provisions IPTV “lines” by driving a **real headless Chrome** against the reseller panel at **`https://thexpanel.xyz`** (logs in, scrapes a CSRF token, and POSTs to the panel’s internal endpoints). It is **not** a REST API.

1. Obtain a reseller account on **thexpanel.xyz**, then set:
   - `RESELLER_USERNAME`, `RESELLER_PASSWORD` — panel login
   - `RESELLER_SERVER_URL` — the customer-facing Xtream/streaming server (e.g. `http://your-host:8080`), returned to customers as their Server URL
   - `RESELLER_API_KEY` — **declared in the template but unused** by the code; leave blank
2. **Package mapping:** `PACKAGE_MAP` in `lib/reseller.js` maps `"<connections>-<term>"` (and `"trial"`) to the panel’s numeric package IDs, and `BOUQUETS` is a hardcoded channel list. **If your panel uses different IDs, edit these** or `getPackageId()` throws for unmapped combos.
3. **Local dev (macOS only):** the code launches Google Chrome from the hardcoded path `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. Install Chrome there. There is no fallback for Linux/Windows dev machines (use demo mode there, or adjust the path).
4. **Serverless (Vercel/Lambda):** no install needed — when `VERCEL`/`AWS_LAMBDA_FUNCTION_NAME` is set, it loads a hosted **`@sparticuz/chromium-min`** binary (pinned to **Chromium v148, x64**). Keep the `@sparticuz/chromium*` package major version (148) in lockstep.
5. `next.config.ts` already lists `serverExternalPackages: ['puppeteer-core', '@sparticuz/chromium-min']` so the binaries aren’t bundled — keep it. Every line-provisioning route sets `export const maxDuration = 60` because a real line creation takes ~30s.

### 6. Environment variables

Full reference (template: `.env.local.example`). **Required** vars must be set for real mode; optional ones have safe fallbacks.

| Variable | Req | Purpose / where to get it |
|---|:--:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase **Project Settings → API → Project URL** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase **API → anon/public** key |
| `SUPABASE_SECRET_KEY` | ✅ | Supabase **API → service_role/secret** key (server-only, `sb_secret_…`) |
| `NEXT_PUBLIC_SITE_URL` | ✅ | Public origin (e.g. `https://yourdomain.com`); used in email links & OAuth/redirect URIs |
| `ADMIN_EMAIL` | ✅ | Server-side admin gate + trial-request notifications. **Must equal** `NEXT_PUBLIC_ADMIN_EMAIL` |
| `NEXT_PUBLIC_ADMIN_EMAIL` | ✅ | Client-side admin gate (browser-exposed). **Must equal** `ADMIN_EMAIL` |
| `ADMIN_NOTIFY_EMAIL` |  | Order/trial-activated notifications (defaults to `ADMIN_EMAIL`) |
| `RESEND_API_KEY` | ✅ | Resend **API Keys** (`re_…`) |
| `RESEND_FROM_EMAIL` |  | Verified sender (defaults to `onboarding@resend.dev`) |
| `WAVE_FULL_ACCESS_TOKEN` | ✅ | Wave full-access API token (Bearer for all GraphQL) |
| `WAVE_BUSINESS_ID` | ✅ | Wave business ID |
| `WAVE_PRODUCT_ID` | ✅ | Wave product/service ID (invoice line item) |
| `WAVE_WEBHOOK_SECRET` | ✅* | HMAC secret for `/api/webhooks/wave`. *Technically optional, but the webhook is **unauthenticated without it** — set it.* |
| `WAVE_CLIENT_ID` |  | Wave OAuth app client ID (only for the OAuth token helper) |
| `WAVE_CLIENT_SECRET` |  | Wave OAuth app client secret (only for the OAuth token helper) |
| `RESELLER_SERVER_URL` | ✅ | Customer-facing streaming server (e.g. `http://host:8080`) |
| `RESELLER_USERNAME` | ✅ | thexpanel.xyz login username |
| `RESELLER_PASSWORD` | ✅ | thexpanel.xyz login password |
| `RESELLER_API_KEY` |  | **Unused** — leave blank |
| `CRON_SECRET` | ✅ | Bearer token authorizing Vercel cron routes. Generate: `openssl rand -hex 32` |
| `NEXT_PUBLIC_DEMO_MODE` / `DEMO_MODE` |  | Set `true` only to force demo mode (omit in production) |

> All `NEXT_PUBLIC_*` values are inlined into the client bundle at **build time** — changing them requires a rebuild/redeploy.

### 7. Run locally

```bash
npm run dev      # next dev — http://localhost:3000
```

Other scripts:

```bash
npm run build    # next build
npm run start    # next start (after build)
npm run lint     # eslint
```

To sanity-check email/integration wiring locally you can trigger routes directly (e.g. `POST /api/trial/request`). Remember: with real Supabase keys present, demo mode is off and real network calls fire.

---

## Deploy to Vercel

The two cron jobs are defined in `vercel.json` and registered automatically on deploy.

```bash
npm i -g vercel
vercel            # link & deploy (or connect the GitHub repo in the Vercel dashboard)
```

**1. Set environment variables** — in **Project → Settings → Environment Variables**, add every required var from the [table above](#6-environment-variables). Set `NEXT_PUBLIC_SITE_URL` to your Vercel domain (or custom domain).

**2. Cron jobs** (`vercel.json`):

| Cron | Schedule (UTC) | Purpose |
|---|---|---|
| `/api/cron/activate-paid-orders` | `*/5 * * * *` (every 5 min) | Sweep `invoiced` orders, activate paid ones |
| `/api/cron/renewal-invoices` | `0 13 * * *` (daily 13:00) | Send Wave renewal invoices 7 & 2 days before expiry |

- **Cron jobs require a Vercel Pro plan** — they won’t run on Hobby.
- **`CRON_SECRET` must be set in the Vercel env.** Vercel attaches it as `Authorization: Bearer <CRON_SECRET>` on each invocation; both routes return **401** if it doesn’t match. If `CRON_SECRET` is unset, legitimate cron calls fail the check and the crons never run.

**3. Register the Wave webhook** at `https://<your-domain>/api/webhooks/wave` and set `WAVE_WEBHOOK_SECRET` (see [Wave](#3-wave-invoicing--payments)).

**4. Supabase redirect URLs** — add your production domain (`https://<your-domain>/**`) to **Authentication → URL Configuration**.

**5. Verify demo mode is OFF** — ensure both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set and you did **not** set `DEMO_MODE`/`NEXT_PUBLIC_DEMO_MODE=true`. Otherwise every route returns harmless mock JSON and nothing real happens.

> **Deploying the demo instead?** Set `NEXT_PUBLIC_DEMO_MODE=true` (or simply don’t set the Supabase keys) and skip the rest — the app runs as the clickable demo with no backend.

---

## Admin access

- Visit `/admin` → **Continue with GitHub**.
- Only the account whose email matches `ADMIN_EMAIL` / `NEXT_PUBLIC_ADMIN_EMAIL` passes the gate (enforced both client- and server-side).
- The dashboard lists all orders with **Check Payment** (poll Wave for an invoice’s status) and **Activate** (provision the line + email credentials) actions.

---

## Plans catalog

Plans are the single source of truth in **`lib/plans.js`** (`export const PLANS`), imported via `@/lib/plans`. Each entry: `{ id, name, connections, term, termLabel, price, perMonth, badge, highlight, description, months }`.

| Tier | Connections | Monthly | Quarterly | Annual |
|---|:--:|--:|--:|--:|
| Solo | 1 | $40 | $100 | $300 |
| Standard | 2 | $60 | $150 *(Most Popular)* | $480 |
| Family | 3 | $80 | $200 | $600 |
| Premium | 4 | $100 | $240 | — |
| Max | 5 | $120 | $300 | — |

Edit `lib/plans.js` to change pricing/tiers — the landing page, plan picker, and confirmation all read from it.

---

## Project structure

```
app/
├── page.tsx                          # Landing (components/NimbusTVLanding.jsx)
├── plans/page.js                     # Plan selection (auth-gated)
├── portal/page.tsx                   # Customer portal
├── admin/page.jsx                    # Admin dashboard (GitHub OAuth)
├── signup/page.jsx                   # Sign-up
├── setup/page.jsx                    # Device setup guide
├── terms/page.tsx                    # Terms of service
├── layout.tsx                        # Root layout, metadata, fonts, footer
├── opengraph-image.tsx               # Generated social card (also reused for Twitter)
├── twitter-image.tsx
├── auth/callback/route.js            # Wave OAuth token-exchange helper
│
├── api/
│   ├── orders/
│   │   ├── request/route.js          # New order — Wave invoice OR activate trial
│   │   └── activate-if-paid/route.js # Portal fast-path payment check
│   ├── trial/request/route.js        # Trial request notification
│   ├── admin/
│   │   ├── orders/route.js           # Fetch all orders (admin-only)
│   │   ├── activate/route.js         # Manually activate a paid order
│   │   └── check-payment/route.js    # Check Wave payment status
│   ├── cron/
│   │   ├── activate-paid-orders/route.js   # Every 5 min — sweep invoiced orders
│   │   └── renewal-invoices/route.js       # Daily — renewal invoices (7d & 2d)
│   ├── webhooks/wave/route.js        # Wave payment webhook — extend line on renewal
│   └── dev/cleanup/route.js          # Dev-only data wipe (403 in production)

components/
├── NimbusTVLanding.jsx               # Marketing landing
├── CustomerPortal.jsx                # Subscription management UI
├── AdminDashboard.jsx                # Order management UI
├── TermsPage.jsx
└── layout/footer.jsx

lib/
├── supabase.js                       # Browser Supabase client (or demo client)
├── wave.js                           # Wave GraphQL helpers
├── reseller.js                       # Puppeteer reseller-panel automation
├── plans.js                          # Plan catalog (source of truth)
├── feature-list.js                   # Landing feature copy
├── demo.js                           # DEMO_MODE flag
├── demo-fixtures.js                  # Mock data
└── demo-supabase.js                  # Mock Supabase client

supabase/                             # Starter schema SQL (see step 2b for the complete schema)
vercel.json                           # Cron definitions
```

---

## Demo mode

`lib/demo.js` exports `DEMO_MODE`, which is **on** when:

1. `NEXT_PUBLIC_DEMO_MODE=true` **or** `DEMO_MODE=true`, **or**
2. The Supabase keys are absent (auto-on) — so a fresh clone “just works”.

When on:

- `lib/supabase.js` returns a **mock client** (`lib/demo-supabase.js`) instead of throwing on missing keys.
- `lib/demo-fixtures.js` supplies all data — a demo customer/admin, one active subscription, five orders across every status, and a fake invoice.
- Every API route and integration helper (`lib/wave.js`, `lib/reseller.js`) short-circuits to canned responses — **no network calls**.
- The demo session persists in `localStorage` (`nimbustv-demo-session`) so it survives full-page navigations; SSR-safe.

Real-mode behavior is byte-for-byte production once the flag is off and real keys are present.

---

## Notes & known limitations

These are worth knowing before going live (all surfaced from the code):

- **Verify demo mode is off in production.** Demo auto-enables if **either** Supabase public key is missing — a partial config silently no-ops every integration. Set both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Set `WAVE_WEBHOOK_SECRET`.** Without it the webhook skips signature verification entirely, leaving `/api/webhooks/wave` unauthenticated.
- **Wave OAuth route mismatch.** `/auth/callback` performs the OAuth token exchange but sends a `redirect_uri` of `/api/wave/callback`, which has **no handler** (the directory is empty). The page also prints env names (`WAVE_OAUTH_ACCESS_TOKEN`, `WAVE_OAUTH_BUSINESS_ID`) that the code doesn’t read — map them to `WAVE_FULL_ACCESS_TOKEN` / `WAVE_BUSINESS_ID` yourself. There’s no token refresh. Easiest path: set the three Wave GraphQL vars directly from the dashboard.
- **`CRON_SECRET` must be set on Vercel** or the cron auth check rejects legitimate invocations; crons also need **Vercel Pro**.
- **Reseller automation is brittle.** It scrapes `thexpanel.xyz`’s HTML and undocumented endpoints; any panel UI change can break provisioning. Local dev assumes **macOS + Chrome at the hardcoded path**. The serverless Chromium is **version-locked to v148 (x64)**.
- **The renew/extend path is unverified.** `extendResellerLine()` has an argument-binding mismatch in its browser callback — treat the renewal line-extension as needing testing/fixing against your panel before relying on it.
- **No activation idempotency lock.** The portal fast-path and the 5-minute cron can both process the same order; activation logic should be made idempotent if you see double-provisioning.
- **Admin GitHub email** must be public/verified and equal to `ADMIN_EMAIL`, or the gate rejects login.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server (`next dev`) |
| `npm run build` | Production build (`next build`) |
| `npm run start` | Serve the production build (`next start`) |
| `npm run lint` | Lint (`eslint`) |

---

## License

MIT — free to use, modify, and distribute for personal or commercial projects.
