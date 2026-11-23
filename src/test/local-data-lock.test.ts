// @vitest-environment node
import { describe, expect, it } from "vitest";
import { withLocalDataWriteLock } from "@/lib/local-data-lock";

describe("local data write coordination", () => {
  it("serializes non-browser write operations through the shared in-process queue", async () => {
    const events: string[] = [];
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });

    const first = withLocalDataWriteLock(async () => {
      events.push("first:start");
      await firstGate;
      events.push("first:end");
    });
    const second = withLocalDataWriteLock(async () => {
      events.push("second:start");
      events.push("second:end");
    });

    await Promise.resolve();
    expect(events).toEqual(["first:start"]);
    releaseFirst();
    await Promise.all([first, second]);
    expect(events).toEqual(["first:start", "first:end", "second:start", "second:end"]);
  });

  it("releases the queue after a failed write so later writes can proceed", async () => {
    await expect(withLocalDataWriteLock(async () => {
      throw new Error("simulated write failure");
    })).rejects.toThrow("simulated write failure");

    const result = await withLocalDataWriteLock(() => "next write completed");
    expect(result).toBe("next write completed");
  });
});
