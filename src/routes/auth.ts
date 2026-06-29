import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env } from "../index";
import {
  signSession,
  verifySession,
  SESSION_TTL_SECONDS,
} from "../auth/session";
import { SESSION_COOKIE } from "../auth/middleware";

// Auth API (Phase 5). Mounted at /api/auth by src/index.ts. Lives OUTSIDE the
// requireAuth gate — the login screen has to reach /users and /login before any
// session exists.
//
// Model (chosen with the developer 2026-06-29): one SHARED ACCESS CODE gates
// the app; after entering it the user picks which seeded identity they are.
// No per-user passwords (the gate is the code), no role separation (role is a
// displayed label). See migration 0006 + src/auth/middleware.ts.

const auth = new Hono<{ Bindings: Env }>();

interface UserRow {
  id: string;
  name: string;
  role: string;
}

// GET /api/auth/users — the identities the login screen offers. Unauthenticated
// by necessity. There are no per-user secrets to leak — only name + role.
auth.get("/users", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, role FROM users ORDER BY name`,
  ).all<UserRow>();
  return c.json({ users: results ?? [] });
});

// POST /api/auth/login — body { code, userId }. The shared code is the gate;
// userId selects which seeded identity the session represents. Wrong code →
// 401 (and we never touch the DB); unknown identity → 400.
auth.post("/login", async (c) => {
  // Fail closed if the gate isn't configured. Without this, an empty/unset
  // ACCESS_CODE would let an empty code "match", and an empty SESSION_SECRET
  // makes signing throw an opaque 500. A 503 says plainly what's wrong. (Also
  // closes the security-review fail-open: never sign with a missing key.)
  const accessCode = c.env.ACCESS_CODE?.trim();
  if (!accessCode || !c.env.SESSION_SECRET) {
    return c.json({ error: "Server authentication is not configured." }, 503);
  }

  let body: Record<string, unknown>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "invalid JSON body" }, 400);
  }

  // Trim both sides so a trailing newline in the stored secret (easy to get
  // when setting it non-interactively) can't silently reject a correct code.
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (code !== accessCode) {
    return c.json({ error: "incorrect access code" }, 401);
  }

  const userId = typeof body.userId === "string" ? body.userId : "";
  const user = await c.env.DB.prepare(
    `SELECT id, name, role FROM users WHERE id = ?`,
  )
    .bind(userId)
    .first<UserRow>();
  if (!user) return c.json({ error: "unknown user" }, 400);

  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = await signSession(
    { uid: user.id, name: user.name, role: user.role, exp },
    c.env.SESSION_SECRET,
  );
  // HttpOnly so JS can't read it; SameSite=Lax is fine for a same-origin SPA.
  // Secure is honoured on https and on localhost (a secure context), so it
  // works in both `wrangler dev` and production.
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return c.json({ user });
});

// GET /api/auth/me — current identity from the cookie, or 401. The SPA calls
// this on load to decide between the app and the login screen.
auth.get("/me", async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  const payload = await verifySession(token, c.env.SESSION_SECRET);
  if (!payload) return c.json({ error: "not authenticated" }, 401);
  return c.json({
    user: { id: payload.uid, name: payload.name, role: payload.role },
  });
});

// POST /api/auth/logout — clear the cookie. Stateless, so there's nothing
// server-side to revoke; expiring the cookie is the whole logout.
auth.post("/logout", (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

export default auth;
