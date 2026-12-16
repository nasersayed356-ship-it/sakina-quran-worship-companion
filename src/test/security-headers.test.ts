import { describe, expect, it } from "vitest";
import { withSecurityHeaders } from "@/lib/security-headers";

describe("response security headers", () => {
  it("adds the baseline protections and required device permissions", async () => {
    const response = withSecurityHeaders(new Response("safe response", { status: 201 }), "https://sakina.example/quran");
    expect(response.status).toBe(201);
    expect(await response.text()).toBe("safe response");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("X-Frame-Options")).toBe("DENY");
    expect(response.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("Permissions-Policy")).toContain("microphone=(self)");
    expect(response.headers.get("Permissions-Policy")).toContain("geolocation=(self)");
    expect(response.headers.get("Permissions-Policy")).toContain("magnetometer=(self)");
    expect(response.headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
  });

  it("does not send HSTS over plain HTTP", () => {
    const response = withSecurityHeaders(new Response(null), "http://localhost:5173/");
    expect(response.headers.get("Strict-Transport-Security")).toBeNull();
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("preserves unrelated existing response headers", () => {
    const response = withSecurityHeaders(new Response("ok", { headers: { "Cache-Control": "no-store" } }), "https://sakina.example/");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
