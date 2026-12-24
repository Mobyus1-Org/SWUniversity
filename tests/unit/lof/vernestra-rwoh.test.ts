import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, yes, no, setForce } from "../priority-fixtures";

describe("LOF_195 Vernestra Rwoh", () => {
  const build = () => { const g = load(board().WithCardInHandForPlayer(1, Cards.units.lof.vernestraRwoh)); setForce(g, 1); return g; };
  it("may use the Force to ready herself", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
  it("may decline", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    await no(g, 1);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
