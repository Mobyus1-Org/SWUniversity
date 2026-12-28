import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.ts26.abandonedTheOrder;
import { TraitContains } from "@/server/engine/core-functions";
import { RestoreAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/restore";

describe("TS26_37 Abandoned the Order", () => {
  it("strips Jedi, grants Restore 1 and may bounce a non-leader unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.sor.obiWanKenobi).WithGroundUnitForPlayer(2, CSF));
    const host = g.state.player1.groundArena[0].playId;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, host);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(TraitContains(Cards.units.sor.obiWanKenobi, "Jedi", 1, host)).toBe(false);
    expect(RestoreAmount(Cards.units.sor.obiWanKenobi, host, 1)).toBe(1);
    expect(F.ids(g.state.player2.hand)).toEqual([CSF]);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.sor.obiWanKenobi).WithGroundUnitForPlayer(2, CSF));
    const host = g.state.player1.groundArena[0].playId;
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, host);
    await F.decline(g);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });
});
