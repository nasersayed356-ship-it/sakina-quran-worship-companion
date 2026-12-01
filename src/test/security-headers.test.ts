import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { withSecurityHeaders } from "@/lib/security-headers";

describe("response security headers", () => {
  it("adds baseline headers without changing the response body or status", async () => {
    const response = withSecurityHeaders(
      new Response("safe response", { status: 201 }),
      "https://sakina.example/quran",
    );

    expect(response.status).toBe(201);
    expect(await response.text()).toBe("safe response");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(response.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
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

  it("preserves existing headers", () => {
    const response = withSecurityHeaders(
      new Response("ok", { headers: { "Cache-Control": "no-store" } }),
      "https://sakina.example/",
    );

    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});


describe("server security header integration", () => {
  it("wraps both successful SSR responses and normalized error responses", () => {
    const serverEntry = readFileSync(
      resolve(process.cwd(), "src/server.ts"),
      "utf8",
    );

    expect(serverEntry).toContain(
      "withSecurityHeaders(await normalizeCatastrophicSsrResponse(response), request.url)",
    );
    expect(serverEntry).toContain(
      "return withSecurityHeaders(",
    );
    expect(serverEntry).toContain("renderErrorPage()");
  });
});
