// lib/demo.js
// ──────────────────────────────────────────────────────────────────────────
// DEMO MODE — single source of truth.
//
// When on, every external integration (Supabase, Wave, Resend, and the IPTV
// reseller panel via Puppeteer) is short-circuited to believable mock data, so
// the entire app is clickable with NO API keys, NO backend and NO network.
//
// The real integration code is never removed — only guarded behind this flag.
// Flip DEMO_MODE off and supply real keys (see README.md → "Environment
// variables" and "Local development") and the app is byte-for-byte production.
//
// It turns on two ways:
//   1. Explicitly —  NEXT_PUBLIC_DEMO_MODE=true  (visible to the browser)
//                    DEMO_MODE=true              (server mirror)
//   2. Automatically — when Supabase keys are absent (the app's only hard,
//      import-time dependency). So a fresh clone with no .env "just works" as a
//      clickable demo.
// ──────────────────────────────────────────────────────────────────────────

export const DEMO_MODE =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
  process.env.DEMO_MODE === "true" ||
  // Auto-on when the one hard dependency has no real keys. Only NEXT_PUBLIC_*
  // vars are readable in the browser bundle, so the client keys off these.
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
