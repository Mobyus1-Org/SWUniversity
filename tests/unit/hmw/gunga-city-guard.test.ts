import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.hmw.gungaCityGuard;
import { HasShielded } from "@/server/engine/card-db/keyword-dictionaries.ts/shielded";

describe("HMW_084 Gunga City Guard", () => {
  it("gains Shielded on a Naboo base or beside another Gungan", () => {
    const alone = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(HasShielded(C, alone.state.player1.groundArena[0].playId, 1)).toBe(false);
    const naboo = F.load(F.board().MyBase(Cards.bases.hmw.greatGrassPlains).WithGroundUnitForPlayer(1, C));
    expect(HasShielded(C, naboo.state.player1.groundArena[0].playId, 1)).toBe(true);
    const pair = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, C));
    expect(HasShielded(C, pair.state.player1.groundArena[0].playId, 1)).toBe(true);
  });

  it("enters with a Shield token on a Naboo base", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.hmw.greatGrassPlains).WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
  });
});
