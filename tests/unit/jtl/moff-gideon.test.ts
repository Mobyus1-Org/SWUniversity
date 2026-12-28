import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.jtl.moffGideon;
import { playCost } from "@/server/engine/card-playability";

describe("JTL_188 Moff Gideon", () => {
  it("makes the opponent's units cost 1 more after it damages their base", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    const before = playCost(g.state, 2, MARINE);
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(playCost(g.state, 2, MARINE)).toBe(before + 1);
  });
});
