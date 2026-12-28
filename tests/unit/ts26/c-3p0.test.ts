import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ts26.c3P0;

describe("TS26_15 C-3P0", () => {
  it("goes to the opponent, and only their opponents may use its Action", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    expect(F.ids(g.state.player2.groundArena)).toContain(C);
    await g.dispatchAsync(2, "pass-action", {});
    const droid = g.state.player2.groundArena.find(u => u.cardId === C)!;
    droid.ready = true;
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: droid.playId });
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });
});
