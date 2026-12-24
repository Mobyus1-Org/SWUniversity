import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes } from "../priority-fixtures";


describe("SEC_190 Soulless One", () => {
  it("may disclose CunningCunningVillainy to ready 2 resources", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.soullessOne).WithCardInHandForPlayer(1, 'SOR_200').WithCardInHandForPlayer(1, 'SOR_200').WithCardInHandForPlayer(1, 'SOR_128'));
    g.state.player1.resources.forEach(r => (r.ready = false));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 1);
    await g.chooseCardFromHandAsync(1, 2);
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(2);
  });
});
