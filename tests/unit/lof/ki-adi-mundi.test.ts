import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, yes, no, setForce, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_146 Ki-Adi-Mundi", () => {
  const build = () => load(board().WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.units.lof.kiAdiMundi));
  it("may use the Force to draw 2", async () => {
    const g = build(); setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(g.state.player1.hand).toHaveLength(2);
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
  it("may decline, and offers nothing without the Force", async () => {
    const g = build(); setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await no(g, 1);
    expect(g.state.player1.hand).toHaveLength(0);
    const h = build();
    await h.playCardFromHandAsync(1, 0);
    expect(prompt(h)).toBeFalsy();
  });
});
