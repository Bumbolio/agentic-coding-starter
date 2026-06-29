// Stateless signed session tokens for the shared-access-code auth (Phase 5).
// There are no passwords and no server-side session store: a token is just the
// signed claim "the bearer entered the access code and chose identity X". We
// HMAC-SHA256 the payload with SESSION_SECRET so it can't be forged or edited
// on the client. Format: base64url(payloadJSON).base64url(hmac) — the body +
// signature halves of a JWT, minus the header we have no use for.

export interface SessionPayload {
  /** users.id of the chosen identity. */
  uid: string;
  name: string;
  role: string;
  /** Unix seconds; the token is invalid at or after this instant. */
  exp: number;
}

/** 30 days — long enough that a pilot user isn't re-entering the code daily. */
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64urlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Return type is pinned to Uint8Array<ArrayBuffer> (not the bare, now-generic
// Uint8Array<ArrayBufferLike>) so the bytes satisfy crypto.subtle's BufferSource.
function base64urlDecode(s: string): Uint8Array<ArrayBuffer> {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/** Sign a payload into a `body.signature` token. */
export async function signSession(
  payload: SessionPayload,
  secret: string,
): Promise<string> {
  const body = base64urlEncode(encoder.encode(JSON.stringify(payload)));
  const key = await hmacKey(secret);
  const sig = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(body)),
  );
  return `${body}.${base64urlEncode(sig)}`;
}

/** Verify signature + expiry. Returns the payload, or null if the token is
 *  missing, malformed, forged, signed with another secret, or expired. */
export async function verifySession(
  token: string | undefined | null,
  secret: string,
): Promise<SessionPayload | null> {
  if (typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot < 1) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);

  const key = await hmacKey(secret);
  let ok = false;
  try {
    // crypto.subtle.verify is a constant-time comparison — don't hand-roll one.
    ok = await crypto.subtle.verify(
      "HMAC",
      key,
      base64urlDecode(sig),
      encoder.encode(body),
    );
  } catch {
    return null;
  }
  if (!ok) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(decoder.decode(base64urlDecode(body)));
  } catch {
    return null;
  }
  if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) {
    return null;
  }
  return payload;
}
