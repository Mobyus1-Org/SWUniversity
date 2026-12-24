import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, no, setForce, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_229 Kylo Ren", () => {
  const build = () => load(board().WithGroundUnitForPlayer(1, Cards.units.lof.kyloRen).WithCardInHandForPlayer(1, "SOR_054")
    .WithCardInDeckForPlayer(1, MARINE));
  it("may use the Force to draw when you play an upgrade on him", async () => {
    const g = build(); setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await yes(g, 1);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
  it("may decline", async () => {
    const g = build(); setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await no(g, 1);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
});
