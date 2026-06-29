import {
  env,
  createExecutionContext,
  waitOnExecutionContext,
} from "cloudflare:test";
import { describe, it, expect } from "vitest";
import app from "../index";

// Phase 5 — shared-access-code auth. One code gates the app; the user then
// picks a seeded identity (migration 0006 seeds Jeff/John/Kelly). No role
// separation — any signed-in identity can call any endpoint. These tests pin
// the gate (right code in, wrong code out) and the session round-trip.

// Must match the ACCESS_CODE binding in vitest.config.ts.
const CODE = "test-access-code";

async function call(req: Request) {
  const ctx = createExecutionContext();
  const res = await app.fetch(req, env, ctx);
  await waitOnExecutionContext(ctx);
  return res;
}

function login(body: unknown) {
  return call(
    new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

/** Pull the `session=…` pair out of a response's Set-Cookie for replay. */
function sessionCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie") ?? "";
  const match = /session=([^;]+)/.exec(setCookie);
  return match ? `session=${match[1]}` : "";
}

describe("GET /api/auth/users", () => {
  it("returns the three seeded identities without auth", async () => {
    const res = await call(new Request("http://localhost/api/auth/users"));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      users: { id: string; name: string; role: string }[];
    };
    const names = body.users.map((u) => u.name).sort();
    expect(names).toEqual(["Jeff", "John", "Kelly"]);
    const jeff = body.users.find((u) => u.name === "Jeff");
    expect(jeff?.role).toBe("Admin");
  });
});

describe("POST /api/auth/login", () => {
  it("401s on the wrong access code", async () => {
    const res = await login({ code: "nope", userId: "user-john" });
    expect(res.status).toBe(401);
    expect(sessionCookie(res)).toBe("");
  });

  it("400s on a valid code but unknown identity", async () => {
    const res = await login({ code: CODE, userId: "user-nobody" });
    expect(res.status).toBe(400);
  });

  it("sets a session cookie and returns the user on success", async () => {
    const res = await login({ code: CODE, userId: "user-kelly" });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      user: { id: string; name: string; role: string };
    };
    expect(body.user).toEqual({
      id: "user-kelly",
      name: "Kelly",
      role: "Underwriter",
    });
    expect(sessionCookie(res)).not.toBe("");
  });
});

describe("GET /api/auth/me", () => {
  it("401s without a session cookie", async () => {
    const res = await call(new Request("http://localhost/api/auth/me"));
    expect(res.status).toBe(401);
  });

  it("returns the identity carried by the session cookie", async () => {
    const cookie = sessionCookie(await login({ code: CODE, userId: "user-john" }));
    const res = await call(
      new Request("http://localhost/api/auth/me", {
        headers: { cookie },
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: { name: string; role: string } };
    expect(body.user.name).toBe("John");
    expect(body.user.role).toBe("Inspector");
  });
});

describe("the /api/orders gate", () => {
  it("401s on the bare collection without a session", async () => {
    const res = await call(new Request("http://localhost/api/orders"));
    expect(res.status).toBe(401);
  });

  it("401s on a sub-path without a session", async () => {
    const res = await call(
      new Request("http://localhost/api/orders/anything/form"),
    );
    expect(res.status).toBe(401);
  });

  it("allows the collection through with a valid session", async () => {
    const cookie = sessionCookie(await login({ code: CODE, userId: "user-jeff" }));
    const res = await call(
      new Request("http://localhost/api/orders", { headers: { cookie } }),
    );
    expect(res.status).toBe(200);
  });
});
