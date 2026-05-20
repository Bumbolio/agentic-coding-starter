import { describe, it, expect } from "vitest";
import { SELF } from "cloudflare:test";

describe("smoke", () => {
  it("GET / returns 200 with 'Windsor' in the HTML", async () => {
    const res = await SELF.fetch("http://example.com/");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toMatch(/Windsor/);
  });
});
