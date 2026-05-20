import { describe, it, expect } from "vitest";
import { env } from "cloudflare:test";

describe("bindings", () => {
  it("env.DB runs SELECT 1", async () => {
    const row = await env.DB.prepare("SELECT 1 as one").first<{ one: number }>();
    expect(row?.one).toBe(1);
  });

  it("env.IMAGES.list() resolves without throwing", async () => {
    const result = await env.IMAGES.list();
    expect(Array.isArray(result.objects)).toBe(true);
  });
});
