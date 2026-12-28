import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.sec.muckrakerCrabDroid;
const attackable = (g: ReturnType<typeof F.load>) => g.dispatchAsync(1, "initiate-attack", { playId: g.state.player1.groundArena[0].playId }).then(() => F.prompt(g)?.fromPlayIds ?? []);

describe("SEC_135 Muckraker Crab Droid", () => {
  it("can't be attacked while ready, can once exhausted", async () => {
    const ready = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C));
    expect(await attackable(ready)).toEqual([]);
    const spent = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, C, false));
    expect(await attackable(spent)).toHaveLength(1);
  });
});
