import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
import { board, load, attack, pick, power } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_202 Rebel Propagandist", () => {
  it("gives another friendly unit +1/+0 and Saboteur", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.units.sec.rebelPropagandist));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    const u = g.state.player1.groundArena[0];
    expect(power(u)).toBe(4);
    expect(HasSaboteur(u.cardId, u.playId, 1)).toBe(true);
  });
  it("does it again when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.rebelPropagandist, true, 3).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(power(g.state.player1.groundArena[0])).toBe(4);
  });
});
