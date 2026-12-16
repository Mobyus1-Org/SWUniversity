import { describe, it, expect } from "vitest";
import { markNotImplemented } from "@/server/cards-impl/implemented-cards";

const entry = (cardId: string) => ({ cardId, label: cardId, type: "Unit" });

describe("markNotImplemented", () => {
  it("flags every card that is not Done on the board", () => {
    const out = markNotImplemented([entry("SOR_001"), entry("SOR_002"), entry("SOR_003")], new Set(["SOR_002"]));
    expect(out.map((c) => [c.cardId, c.notImplemented])).toEqual([
      ["SOR_001", true],
      ["SOR_002", undefined],
      ["SOR_003", true],
    ]);
  });

  it("leaves Done cards untouched (no flag key at all, to keep the payload small)", () => {
    const [done] = markNotImplemented([entry("SOR_002")], new Set(["SOR_002"]));
    expect("notImplemented" in done).toBe(false);
  });

  it("flags nothing when the board could not be read — never a false warning", () => {
    const out = markNotImplemented([entry("SOR_001")], null);
    expect(out.every((c) => c.notImplemented === undefined)).toBe(true);
  });

  it("does not mutate its input", () => {
    const input = [entry("SOR_001")];
    markNotImplemented(input, new Set());
    expect("notImplemented" in input[0]).toBe(false);
  });
});
