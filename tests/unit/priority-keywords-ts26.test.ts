import { describe, it, expect } from "vitest";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { RestoreAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/restore";

describe("printed keywords on the TS26 priority cards", () => {
  it("Darth Sidious has Hidden and Jendirian Valley has Restore 1", () => {
    expect(HasHidden("TS26_13")).toBe(true);
    expect(RestoreAmount("TS26_18")).toBe(1);
  });
});
