// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { fetchMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
}));

vi.mock("@tanstack/react-start/server-entry", () => ({
  default: { fetch: fetchMock },
}));

import server from "../server";

const request = new Request("https://sakina.example/");

function expectBaselineHeaders(response: Response) {
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  expect(response.headers.get("x-frame-options")).toBe("DENY");
}

describe("SAKINA server security response boundary", () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("applies baseline security headers to successful SSR responses", async () => {
    fetchMock.mockResolvedValue(new Response("<main>SAKINA</main>", {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    }));

    const response = await server.fetch(request, {}, {});

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expectBaselineHeaders(response);
    await expect(response.text()).resolves.toContain("SAKINA");
  });

  it("applies baseline security headers to normalized h3 SSR error pages", async () => {
    fetchMock.mockResolvedValue(new Response(
      JSON.stringify({ unhandled: true, message: "HTTPError" }),
      { status: 500, headers: { "content-type": "application/json" } },
    ));
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await server.fetch(request, {}, {});

    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toContain("text/html");
    expectBaselineHeaders(response);
    await expect(response.text()).resolves.toContain("تعذّر تحميل الصفحة");
  });

  it("applies baseline security headers when the server entry throws", async () => {
    fetchMock.mockRejectedValue(new Error("SSR failure"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await server.fetch(request, {}, {});

    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toContain("text/html");
    expectBaselineHeaders(response);
    await expect(response.text()).resolves.toContain("حدث خطأ غير متوقع");
  });
});
