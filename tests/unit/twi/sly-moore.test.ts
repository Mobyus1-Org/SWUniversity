import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.twi.slyMoore;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(2, "pass-action", {}); await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

describe("TWI_211 Sly Moore", () => {
  it("takes and readies an enemy token until regroup", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, Cards.units.token.battleDroid, false));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena.find(u => u.cardId === Cards.units.token.battleDroid)?.ready).toBe(true);
    await regroup(g);
    expect(F.ids(g.state.player2.groundArena)).toEqual([Cards.units.token.battleDroid]);
  });
});
