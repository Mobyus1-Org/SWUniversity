import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_139 Miraj Scintel", () => {
  it("may deal 3 to an undamaged unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, BIG, true, 1).WithCardInHandForPlayer(1, Cards.units.sec.mirajScintel));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player2.groundArena[1].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });
  it("gives Overwhelm to friendly units attacking a damaged unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(1, Cards.units.sec.mirajScintel).WithGroundUnitForPlayer(2, MARINE, true, 2));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.base.damage).toBe(2);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, "SOR_046").WithCardInHandForPlayer(1, "SEC_139"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual(g.state.player2.groundArena.map(() => 0));
  });
});
