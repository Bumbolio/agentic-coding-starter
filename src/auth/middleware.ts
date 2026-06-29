import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import type { Env } from "../index";
import { verifySession } from "./session";

// Name of the session cookie. Shared by the auth routes (which set/clear it)
// and the gate below (which reads it) so the string lives in one place.
export const SESSION_COOKIE = "session";

// requireAuth — the app-wide gate (Phase 5). v1 was open access (PRD §6); this
// flips the feature API to "must have a valid session". There is deliberately
// NO role check here: the chosen model is login-only with no role separation,
// so any signed-in identity may call any endpoint. (Full role separation per
// PRD Risk 2 is a later pass — it would branch on payload.role here.)
export const requireAuth: MiddlewareHandler<{ Bindings: Env }> = async (
  c,
  next,
) => {
  const token = getCookie(c, SESSION_COOKIE);
  const payload = await verifySession(token, c.env.SESSION_SECRET);
  if (!payload) return c.json({ error: "authentication required" }, 401);
  await next();
};
