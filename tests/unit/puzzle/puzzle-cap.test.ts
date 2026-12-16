import { describe, it, expect } from "vitest";
import { countTowardCap, DEFAULT_PUZZLE_CAP, PUZZLE_CAP_MESSAGE, resolvePuzzleCap } from "@/util/puzzle-cap";

describe("resolvePuzzleCap", () => {
  it("defaults to 25 when the user has no override", () => {
    expect(DEFAULT_PUZZLE_CAP).toBe(25);
    expect(resolvePuzzleCap(undefined)).toBe(25);
    expect(resolvePuzzleCap(null)).toBe(25);
  });

  it("honours a per-user override set in Mongo", () => {
    expect(resolvePuzzleCap(50)).toBe(50);
    expect(resolvePuzzleCap(0)).toBe(0); // 0 is a real value: "may not create any"
  });

  it("falls back to the default for junk values rather than locking someone out or lifting the cap", () => {
    for (const bad of [-1, 1.5, NaN, Infinity, "30", {}, true]) expect(resolvePuzzleCap(bad)).toBe(25);
  });
});

describe("countTowardCap", () => {
  it("counts everything that is not yet deployed", () => {
    const docs = [{ status: "hidden" }, { status: "review" }, { status: "needs-work" }, { status: "test" }, { status: "deployed" }];
    expect(countTowardCap(docs)).toBe(4);
  });

  it("does not count deployed puzzles, which have passed review", () => {
    expect(countTowardCap([{ status: "deployed" }, { status: "deployed" }])).toBe(0);
  });

  it("reads legacy puzzles through the old deploy flag", () => {
    expect(countTowardCap([{ deploy: true }, { deploy: false }, {}])).toBe(2);
  });
});

describe("cap message", () => {
  it("tells the user what to do without revealing the number", () => {
    expect(PUZZLE_CAP_MESSAGE).toMatch(/delete an existing one/i);
    expect(PUZZLE_CAP_MESSAGE).not.toMatch(/\d/);
  });
});
