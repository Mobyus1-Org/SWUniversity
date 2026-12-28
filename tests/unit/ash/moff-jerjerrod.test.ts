import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ash.moffJerjerrod;

describe("ASH_094 Moff Jerjerrod", () => {
  it("may defeat itself to double the tokens you create", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.ts26.assaultLanderLaat));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    expect(g.state.player1.groundArena.filter(u => u.cardId === Cards.units.token.cloneTrooper)).toHaveLength(4);
    expect(g.state.player1.groundArena.some(u => u.cardId === C)).toBe(false);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.ts26.assaultLanderLaat));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player1.groundArena.filter(u => u.cardId === Cards.units.token.cloneTrooper)).toHaveLength(2);
    expect(g.state.player1.groundArena.some(u => u.cardId === C)).toBe(true);
  });
});
