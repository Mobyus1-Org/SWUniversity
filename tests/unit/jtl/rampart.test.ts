import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.jtl.rampart;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); await g.passResourceAsync(1); await g.passResourceAsync(2); };

describe("JTL_182 Rampart", () => {
  it("stays exhausted at regroup below 4 power", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C, false));
    await regroup(g);
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });
});
