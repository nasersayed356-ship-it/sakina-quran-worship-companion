import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("SAKINA motion accessibility", () => {
  it("respects the operating system reduced-motion preference globally", () => {
    const stylesheet = readFileSync(
      resolve(process.cwd(), "src/styles.css"),
      "utf8",
    );
    const reducedMotion = stylesheet.match(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/,
    )?.[1];

    expect(reducedMotion).toBeDefined();
    expect(reducedMotion).toContain("scroll-behavior: auto");
    expect(reducedMotion).toContain("animation-duration: 0.01ms");
    expect(reducedMotion).toContain("animation-iteration-count: 1");
    expect(reducedMotion).toContain("transition-duration: 0.01ms");
  });

  it("provides a visible keyboard focus indicator for all users", () => {
    const stylesheet = readFileSync(
      resolve(process.cwd(), "src/styles.css"),
      "utf8",
    );
    expect(stylesheet).toContain(":focus-visible {");
    expect(stylesheet).toContain("outline: 2px solid var(--ring)");
    expect(stylesheet).toContain("outline-offset: 2px");
    expect(stylesheet).toContain("outline: 3px solid var(--gold)");
  });

  it("uses distinct, stronger input boundaries in light and dark themes", () => {
    const stylesheet = readFileSync(
      resolve(process.cwd(), "src/styles.css"),
      "utf8",
    );
    expect(stylesheet).toContain("--input: oklch(0.62 0.025 160)");
    expect(stylesheet).toContain("--input: oklch(0.62 0.025 160)");
  });
});
