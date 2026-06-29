import { Hono } from "hono";
import orders from "./routes/orders";
import forms from "./routes/forms";
import photos from "./routes/photos";
import decisions from "./routes/decisions";
import auth from "./routes/auth";
import { requireAuth } from "./auth/middleware";

/**
 * Cloudflare bindings available to the Worker. Declared in wrangler.toml.
 * R2 (PHOTOS) is added in Phase 3 once the token has the r2 scope.
 */
export interface Env {
  DB: D1Database;
  // Photo storage (Phase 3). Image bytes live here; D1 holds only metadata +
  // the r2_key pointer. Declared in wrangler.toml — `wrangler deploy` needs a
  // token with the r2 scope (or the bucket created in the dashboard) first.
  PHOTOS: R2Bucket;
  // Static SPA assets (Phase 1). Workers serves a built file if one matches
  // the path, otherwise falls through to this Worker; unmatched non-API paths
  // fall back to index.html (single-page-application mode in wrangler.toml).
  ASSETS: Fetcher;
  // Auth (Phase 5). ACCESS_CODE is the single shared gate code; SESSION_SECRET
  // signs session cookies. Both are secrets — set via `wrangler secret put`
  // in production and `.dev.vars` locally (never committed).
  ACCESS_CODE: string;
  SESSION_SECRET: string;
}

const app = new Hono<{ Bindings: Env }>();

// Smoke-test route. Phase 0's only endpoint — proves the deploy pipeline works
// end to end before any feature code lands.
app.get("/health", (c) => c.json({ status: "ok" }));

// Auth API (Phase 5). Mounted BEFORE the gate below — login/users/me must be
// reachable without a session. See src/routes/auth.ts.
app.route("/api/auth", auth);

// The gate. Everything under /api/orders now requires a valid session cookie
// (v1 was open access, PRD §6). Registered before the feature routes so Hono
// runs it first. No role check — login-only, no role separation (the model
// chosen with the developer); revisit for PRD Risk 2. Both the bare collection
// (`/api/orders` — list/create) and the sub-paths (`/api/orders/*`) are gated;
// the wildcard alone would leave the collection path open.
app.use("/api/orders", requireAuth);
app.use("/api/orders/*", requireAuth);

// Feature API. Everything the SPA talks to lives under /api. `orders` owns
// the collection routes (/api/orders); `forms` owns the per-order inspection
// routes (/api/orders/:id/form, /:id/submit); `photos` owns the section
// attachment routes; `decisions` owns Kelly's review-and-record endpoints.
// No path overlap between them.
app.route("/api/orders", orders);
app.route("/api/orders", forms);
app.route("/api/orders", photos);
app.route("/api/orders", decisions);

export default app;
