import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("app shell public asset paths", () => {
  it("resolves the brand icon relative to the configured application base URL", () => {
    const appShell = readFileSync(
      resolve(process.cwd(), "src/components/AppShell.tsx"),
      "utf8",
    );

    expect(appShell).toContain('src={`${import.meta.env.BASE_URL}icons/icon-192.png`}');
    expect(appShell).not.toContain('src="/icons/icon-192.png"');
  });
});
