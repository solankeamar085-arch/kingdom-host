import { describe, expect, it } from "vitest";
import { validateSameOrigin } from "./same-origin-check";

describe("same-origin guard", () => {
  it("accepts exact HTTPS origin", () => {
    expect(validateSameOrigin("https://kingdom-host.vercel.app", "https://kingdom-host.vercel.app").ok).toBe(true);
  });

  it("rejects missing, malformed, or foreign origins", () => {
    expect(validateSameOrigin(null, "https://kingdom-host.vercel.app")).toMatchObject({ ok: false, status: 403 });
    expect(validateSameOrigin("not a URL", "https://kingdom-host.vercel.app")).toMatchObject({ ok: false, status: 403 });
    expect(validateSameOrigin("https://evil.example", "https://kingdom-host.vercel.app")).toMatchObject({ ok: false, status: 403 });
  });

  it("rejects protocol downgrade", () => {
    expect(validateSameOrigin("http://kingdom-host.vercel.app", "https://kingdom-host.vercel.app")).toMatchObject({ ok: false, status: 403 });
  });

  it("allows localhost HTTP for local development", () => {
    expect(validateSameOrigin("http://localhost:3000", "http://localhost:3000").ok).toBe(true);
  });
});
