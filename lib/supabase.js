import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { DEMO_MODE } from "./demo";
import { createDemoClient } from "./demo-supabase";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// In real mode the app cannot run without these. In demo mode we never touch
// Supabase, so don't throw — return the mock client below instead.
if (!DEMO_MODE && (!url || !key)) {
  throw new Error(
    "Missing Supabase env vars. Copy .env.local.example → .env.local and fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart the dev server. (Or set NEXT_PUBLIC_DEMO_MODE=true to run the clickable demo with no backend.)"
  );
}

let client;

export function createClient() {
  if (!client) {
    client = DEMO_MODE ? createDemoClient() : createSupabaseClient(url, key);
  }
  return client;
}
