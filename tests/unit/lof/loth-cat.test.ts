import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_207 Loth-Cat", () => {
  it("may exhaust a ground unit when played", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithSpaceUnitForPlayer(2, Cards.units.lof.jediVector).WithCardInHandForPlayer(1, Cards.units.lof.lothCat));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player2.spaceArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });
  it("may exhaust a ground unit when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.lof.lothCat).WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await yes(g, 1);
    await pick(g, 1, g.state.player2.groundArena[1].playId);
    expect(g.state.player2.groundArena[1].ready).toBe(false);
  });
  it("may decline to exhaust when played", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, "SOR_046").WithCardInHandForPlayer(1, "LOF_207"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player2.groundArena.every(u => u.ready)).toBe(true);
  });
});
