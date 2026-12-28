import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ts26.dookusSolarSailer;
import { HealBaseForPlayer } from "@/server/engine/core-functions";

describe("TS26_38 Dooku's Solar Sailer", () => {
  it("gives XP to another Separatist if a base was healed this phase", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.common.blue30HP, 5).WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.ts26.generalGrievous));
    HealBaseForPlayer(g.state, 1, 2, []);
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
  });

  it("does nothing otherwise", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.ts26.generalGrievous));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeUndefined();
  });
});
