import { describe, it, expect } from "vitest";
import {
  signSession,
  verifySession,
  SESSION_TTL_SECONDS,
  type SessionPayload,
} from "./session";

// Phase 5 auth. The session token is a stateless signed claim — no server
// store — so these tests pin the two properties that matter: a token we signed
// verifies back to the same payload, and anything we didn't sign (tampered,
// wrong secret, expired) is rejected rather than trusted.

const SECRET = "test-session-secret";

function freshPayload(over: Partial<SessionPayload> = {}): SessionPayload {
  return {
    uid: "user-kelly",
    name: "Kelly",
    role: "Underwriter",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    ...over,
  };
}

describe("session token", () => {
  it("round-trips a payload it signed", async () => {
    const payload = freshPayload();
    const token = await signSession(payload, SECRET);
    const verified = await verifySession(token, SECRET);
    expect(verified).toEqual(payload);
  });

  it("rejects a tampered payload", async () => {
    const token = await signSession(freshPayload(), SECRET);
    // Flip a character in the body half (before the dot).
    const [body, sig] = token.split(".");
    const tampered = `${body.slice(0, -1)}${body.slice(-1) === "A" ? "B" : "A"}.${sig}`;
    expect(await verifySession(tampered, SECRET)).toBeNull();
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await signSession(freshPayload(), "some-other-secret");
    expect(await verifySession(token, SECRET)).toBeNull();
  });

  it("rejects an expired token", async () => {
    const token = await signSession(
      freshPayload({ exp: Math.floor(Date.now() / 1000) - 1 }),
      SECRET,
    );
    expect(await verifySession(token, SECRET)).toBeNull();
  });

  it("rejects garbage that isn't a token", async () => {
    expect(await verifySession("not-a-token", SECRET)).toBeNull();
    expect(await verifySession("", SECRET)).toBeNull();
  });
});
