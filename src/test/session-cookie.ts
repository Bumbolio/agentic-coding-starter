import { env } from "cloudflare:test";
import { signSession, SESSION_TTL_SECONDS } from "../auth/session";

// Test helper (Phase 5). The route tests for /api/orders were written before
// auth existed; rather than make each one log in, they attach a pre-signed
// session for the seeded "Jeff" identity. Auth itself — the gate, the login
// flow, wrong-code rejection — is covered directly by src/routes/auth.test.ts.

/** A valid `session=…` Cookie header value, signed with the test secret. */
export async function testSessionCookie(): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = await signSession(
    { uid: "user-jeff", name: "Jeff", role: "Admin", exp },
    env.SESSION_SECRET,
  );
  return `session=${token}`;
}

/** Clone `req` with the test session cookie attached, unless it already has
 *  one (so a test can still exercise the unauthenticated path on purpose). */
export async function withTestSession(req: Request): Promise<Request> {
  if (req.headers.has("cookie")) return req;
  const headers = new Headers(req.headers);
  headers.set("cookie", await testSessionCookie());
  return new Request(req, { headers });
}
