import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_155 Alexsandr Kallus", () => {
  it("gives other friendly unique units Raid 2 while you have the initiative", async () => {
    const g = load(board().WithInitiativePlayerBeing(1).WithGroundUnitForPlayer(1, Cards.units.sec.alexsandrKallus).WithGroundUnitForPlayer(1, Cards.units.sec.kinoLoy).WithGroundUnitForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    expect(g.state.player2.base.damage).toBe(3);
  });
  it("gives none without it", async () => {
    const g = load(board().WithInitiativePlayerBeing(2).WithGroundUnitForPlayer(1, Cards.units.sec.alexsandrKallus).WithGroundUnitForPlayer(1, Cards.units.sec.kinoLoy));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    expect(g.state.player2.base.damage).toBe(1);
  });
  it("deals 2 to each of up to 3 ground units when played", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, BIG).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.alexsandrKallus));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId, g.state.player2.groundArena[1].playId);
    expect(g.state.player2.groundArena.map(u => u.damage)).toEqual([2, 2]);
  });
});
