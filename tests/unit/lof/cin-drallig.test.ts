import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, upgradeIds } from "../priority-fixtures";

describe("LOF_150 Cin Drallig", () => {
  const SABER = "SOR_054"; // Jedi Lightsaber
  const build = () => load(board().WithCardInHandForPlayer(1, Cards.units.lof.cinDrallig).WithCardInHandForPlayer(1, SABER));
  it("may play a Lightsaber on himself for free and ready", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    const before = g.state.player1.resources.filter(r => r.ready).length;
    await g.chooseCardFromHandAsync(1, 0);
    const cin = g.state.player1.groundArena[0];
    expect(upgradeIds(cin)).toEqual([SABER]);
    expect(cin.ready).toBe(true);
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(before);
  });
  it("may decline", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(1, "choose-target", {});
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(g.state.player1.hand).toHaveLength(1);
  });
});
