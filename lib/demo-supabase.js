// lib/demo-supabase.js
// ──────────────────────────────────────────────────────────────────────────
// A minimal mock of the Supabase JS client, used only when DEMO_MODE is on.
// It implements just the surface the app actually calls — enough for auth and
// table reads to resolve to demo fixtures with no keys and no network.
//
// The real client throws at import when Supabase env vars are missing, which
// would crash signup, plans, portal and the admin gate before any page
// renders. Returning this shim instead unblocks every client component with
// zero edits to those components.
// ──────────────────────────────────────────────────────────────────────────

import {
  DEMO_CUSTOMER,
  DEMO_ADMIN,
  demoSession,
  DEMO_SUBSCRIPTIONS,
} from "./demo-fixtures";

// ── Session persistence ─────────────────────────────────────────────────────
// supabase-js keeps its session in localStorage so it survives full-page loads;
// the demo client mirrors that. Without it, the module-local `session` below
// resets to null on every `window.location.href` navigation (signup → /plans,
// portal "add line", success → portal), and the auth-gated pages would bounce
// straight back to /signup. SSR-safe: no-ops when `window` is absent.
const STORAGE_KEY = "nimbustv-demo-session";

function loadPersisted() {
  if (typeof window === "undefined") return { session: null, kind: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { session: null, kind: null };
    const parsed = JSON.parse(raw);
    return { session: parsed.session ?? null, kind: parsed.kind ?? null };
  } catch {
    return { session: null, kind: null };
  }
}

function savePersisted(session, kind) {
  if (typeof window === "undefined") return;
  try {
    if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ session, kind }));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage disabled (private mode / quota) — the demo still works in-memory
    // for the current page; persistence just won't survive a navigation.
  }
}

// Which rows a table query resolves to, given the current session kind.
function tableRows(table, kind) {
  if (table === "subscriptions") {
    // Only a "returning" customer (one who signs in through the portal) has a
    // live subscription. A brand-new signup starts empty, so the purchase
    // funnel (trial + paid plans) stays fully explorable.
    return kind === "customer" ? DEMO_SUBSCRIPTIONS : [];
  }
  // Orders reach the admin via the guarded /api/admin/orders route, not this
  // client mock — so keep the portal's invoiced-order queries empty (no noisy
  // "payment received" banner for the demo customer).
  return [];
}

// A chainable, thenable query builder that ignores filters and resolves
// fixtures. Every filter/modifier returns `this`; `await`ing it resolves to
// `{ data, error }` just like supabase-js.
function makeQuery(table, getKind) {
  let single = false;
  const builder = {
    select() { return builder; },
    insert() { return builder; },
    update() { return builder; },
    delete() { return builder; },
    upsert() { return builder; },
    eq() { return builder; },
    neq() { return builder; },
    is() { return builder; },
    not() { return builder; },
    in() { return builder; },
    gte() { return builder; },
    lte() { return builder; },
    gt() { return builder; },
    lt() { return builder; },
    order() { return builder; },
    limit() { return builder; },
    range() { return builder; },
    single() { single = true; return builder; },
    maybeSingle() { single = true; return builder; },
    throwOnError() { return builder; },
    then(resolve, reject) {
      const rows = tableRows(table, getKind());
      const data = single ? (rows[0] ?? null) : rows;
      return Promise.resolve({ data, error: null }).then(resolve, reject);
    },
  };
  return builder;
}

export function createDemoClient() {
  // Rehydrate from localStorage so a session created on one page survives the
  // full-page navigations the app uses (window.location.href).
  const persisted = loadPersisted();
  let session = persisted.session;
  // null | 'customer-new' (just signed up) | 'customer' (portal login) | 'admin'
  let kind = persisted.kind;
  const listeners = new Set();

  function setSession(next, nextKind) {
    session = next;
    kind = nextKind;
    savePersisted(next, nextKind);
    for (const cb of listeners) cb(next ? "SIGNED_IN" : "SIGNED_OUT", next);
  }

  const auth = {
    async getSession() {
      return { data: { session }, error: null };
    },
    async getUser() {
      return { data: { user: session?.user ?? null }, error: null };
    },
    async signUp() {
      // New account → no subscription yet (funnel stays explorable).
      setSession(demoSession(DEMO_CUSTOMER), "customer-new");
      return { data: { user: DEMO_CUSTOMER, session }, error: null };
    },
    async signInWithPassword() {
      // Returning customer → portal shows their active subscription.
      setSession(demoSession(DEMO_CUSTOMER), "customer");
      return { data: { user: DEMO_CUSTOMER, session }, error: null };
    },
    async signInWithOAuth() {
      // Admin "GitHub" login → open the admin dashboard. No real redirect; the
      // session is set inline and onAuthStateChange reveals the dashboard.
      setSession(demoSession(DEMO_ADMIN), "admin");
      return { data: { provider: "github", url: null }, error: null };
    },
    async signOut() {
      setSession(null, null);
      return { error: null };
    },
    onAuthStateChange(cb) {
      listeners.add(cb);
      // Mirror supabase-js: emit the initial session asynchronously so
      // components that flip `loading = false` inside the callback do so.
      Promise.resolve().then(() => cb("INITIAL_SESSION", session));
      return {
        data: { subscription: { unsubscribe() { listeners.delete(cb); } } },
      };
    },
  };

  return {
    auth,
    from(table) { return makeQuery(table, () => kind); },
  };
}
