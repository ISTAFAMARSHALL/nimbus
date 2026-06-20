// lib/demo-fixtures.js
// ──────────────────────────────────────────────────────────────────────────
// Believable mock data served throughout the app when DEMO_MODE is on.
// Nothing here is real — every email, credential and ID is fabricated.
// ──────────────────────────────────────────────────────────────────────────

function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

function isoDateTime(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString();
}

// Admin email the demo "logs in" as. Matches NEXT_PUBLIC_ADMIN_EMAIL when set
// so AdminDashboard's email gate passes; otherwise a harmless placeholder.
export const DEMO_ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@nimbustv.demo";

// ── Auth ──────────────────────────────────────────────────────────────────
export const DEMO_CUSTOMER = {
  id: "demo-user-0001",
  aud: "authenticated",
  role: "authenticated",
  email: "demo.customer@nimbustv.demo",
  user_metadata: { full_name: "Demo Customer" },
  app_metadata: { provider: "email" },
};

export const DEMO_ADMIN = {
  id: "demo-admin-0001",
  aud: "authenticated",
  role: "authenticated",
  email: DEMO_ADMIN_EMAIL,
  user_metadata: { full_name: "Demo Admin" },
  app_metadata: { provider: "github" },
};

export function demoSession(user) {
  return {
    access_token: "demo-access-token",
    refresh_token: "demo-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  };
}

// ── Customer portal ─────────────────────────────────────────────────────────
// One active subscription, shown to a "returning" customer (one who signs in
// through the portal). Column names mirror the `subscriptions` table so the
// portal's SubscriptionCard + CredentialRow render fully.
export const DEMO_SUBSCRIPTIONS = [
  {
    id: "demo-sub-0001",
    user_id: DEMO_CUSTOMER.id,
    plan_name: "Premium",
    plan_term: "quarterly",
    connections: 4,
    status: "active",
    start_date: isoDate(-21),
    end_date: isoDate(69),
    iptv_server_url: "http://demo.nimbus.tv:8080",
    iptv_username: "nh_demo01",
    iptv_password: "Demo-Stream-2451",
    reseller_line_id: "nh_demo01",
    created_at: isoDateTime(-21),
  },
];

// ── Admin dashboard ─────────────────────────────────────────────────────────
// Orders spanning every status so the stats grid, filter pills and per-status
// action buttons (Activate / Check Payment / View Invoice) all populate.
export const DEMO_ORDERS = [
  { id: "demo-ord-1001", user_id: "demo-user-1001", user_email: "ava.thompson@example.com", user_name: "Ava Thompson", plan_id: "premium-quarterly",  plan_name: "Premium",    plan_term: "quarterly", connections: 4, price: 240, status: "active",   wave_invoice_id: "inv_demo_5001", wave_invoice_url: "#", created_at: isoDateTime(-12) },
  { id: "demo-ord-1002", user_id: "demo-user-1002", user_email: "liam.carter@example.com",  user_name: "Liam Carter",  plan_id: "standard-quarterly", plan_name: "Standard",   plan_term: "quarterly", connections: 2, price: 150, status: "invoiced", wave_invoice_id: "inv_demo_5002", wave_invoice_url: "#", created_at: isoDateTime(-3)  },
  { id: "demo-ord-1003", user_id: "demo-user-1003", user_email: "noah.patel@example.com",   user_name: "Noah Patel",   plan_id: "family-annual",      plan_name: "Family",     plan_term: "annual",    connections: 3, price: 600, status: "paid",     wave_invoice_id: "inv_demo_5003", wave_invoice_url: "#", created_at: isoDateTime(-1)  },
  { id: "demo-ord-1004", user_id: "demo-user-1004", user_email: "emma.diaz@example.com",    user_name: "Emma Diaz",    plan_id: "solo-monthly",       plan_name: "Solo",       plan_term: "monthly",   connections: 1, price: 40,  status: "pending",  wave_invoice_id: null,            wave_invoice_url: null, created_at: isoDateTime(0)  },
  { id: "demo-ord-1005", user_id: "demo-user-1005", user_email: "oliver.kim@example.com",   user_name: "Oliver Kim",   plan_id: "free-trial",         plan_name: "Free Trial", plan_term: "trial",     connections: 1, price: 0,   status: "paid",     wave_invoice_id: null,            wave_invoice_url: null, created_at: isoDateTime(-1)  },
];

// ── Wave ────────────────────────────────────────────────────────────────────
export const DEMO_WAVE_INVOICE = {
  invoiceId: "inv_demo_1001",
  invoiceUrl: "https://demo.invoice.nimbustv.demo/inv_demo_1001",
  customerId: "cust_demo_001",
};
