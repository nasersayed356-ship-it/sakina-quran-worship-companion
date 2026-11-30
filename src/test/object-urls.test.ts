import { describe, expect, it, vi } from "vitest";
import { revokeTrackedObjectUrls } from "@/lib/object-urls";

describe("tracked object URL cleanup", () => {
  it("revokes every tracked URL and empties the registry", () => {
    const urls = new Set(["blob:first", "blob:second"]);
    const revoke = vi.fn();

    revokeTrackedObjectUrls(urls, revoke);

    expect(revoke.mock.calls).toEqual([["blob:first"], ["blob:second"]]);
    expect(urls.size).toBe(0);
  });

  it("does nothing when the registry is empty", () => {
    const revoke = vi.fn();
    revokeTrackedObjectUrls(new Set(), revoke);
    expect(revoke).not.toHaveBeenCalled();
  });
});
