import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { isNavItemActive } from "@/lib/nav";

const routerSource = readFileSync(resolve(process.cwd(), "src/router.tsx"), "utf8");
const rootSource = readFileSync(resolve(process.cwd(), "src/routes/__root.tsx"), "utf8");
const shellSource = readFileSync(resolve(process.cwd(), "src/components/AppShell.tsx"), "utf8");

describe("SAKINA navigation matching", () => {
  it("matches exact routes and their nested pages without matching lookalike prefixes", () => {
    expect(isNavItemActive("/", "/")).toBe(true);
    expect(isNavItemActive("/quran", "/quran")).toBe(true);
    expect(isNavItemActive("/quran/2", "/quran")).toBe(true);
    expect(isNavItemActive("/quran-settings", "/quran")).toBe(false);
    expect(isNavItemActive("/qiyam", "/quran")).toBe(false);
    expect(isNavItemActive("/qiyam", "/")).toBe(false);
  });
});

describe("SAKINA navigation safety", () => {
  it("keeps navigation under TanStack Router with scroll restoration enabled", () => {
    expect(routerSource).toContain("createRouter({");
    expect(routerSource).toContain("scrollRestoration: true");
    expect(shellSource).toContain('import { Link, useLocation, useNavigate, useRouter, useRouterState } from "@tanstack/react-router"');
  });

  it("does not replace browser history or install a global popstate redirect", () => {
    expect(routerSource).not.toMatch(/window\.history\.(?:back|go|pushState|replaceState)/);
    expect(rootSource).not.toMatch(/window\.history\.(?:back|go|pushState|replaceState)/);
    expect(rootSource).not.toContain('addEventListener("popstate"');
    expect(shellSource).not.toContain('addEventListener("popstate"');
  });

  it("provides a keyboard skip link to the main content landmark", () => {
    expect(shellSource).toContain('href="#main-content"');
    expect(shellSource).toContain("تخطي إلى المحتوى الرئيسي");
    expect(shellSource).toContain('<main id="main-content" tabIndex={-1}');
  });

  it("announces the active quick-navigation destination to assistive technology", () => {
    const quickNavigation = shellSource.split('aria-label="التنقل السريع"')[1] ?? "";
    expect(quickNavigation).toContain('aria-current={active ? "page" : undefined}');
  });

  it("keeps the mobile menu trigger comfortably sized and hides its decorative icon", () => {
    expect(shellSource).toContain('min-h-12 min-w-12 rounded-lg p-3');
    expect(shellSource).toContain('<Menu className="size-6" aria-hidden="true" />');
  });

  it("increases the senior-mode section toggle text and touch area", () => {
    expect(shellSource).toContain('settings.seniorMode && "py-3.5 text-base font-medium"');
  });

  it("keeps quick navigation touch targets at least 48px and enlarges them in senior mode", () => {
    expect(shellSource).toContain("flex min-h-12 flex-col items-center justify-center");
    expect(shellSource).toContain('settings.seniorMode && "min-h-14 text-sm font-medium"');
  });

  it("closes the mobile navigation drawer after selecting an internal route", () => {
    expect(shellSource).toContain("<Sheet open={open} onOpenChange={setOpen}>");
    expect(shellSource).toContain("<NavList onNavigate={() => setOpen(false)} />");
    expect(shellSource).toContain("onClick={onNavigate}");
  });

  it("keeps navigation actions as router links rather than forced full-page reloads", () => {
    expect(shellSource.match(/<Link/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
    expect(shellSource).not.toContain("window.location.href");
    expect(shellSource).not.toContain("window.location.reload");
  });
});
