import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { board, load, attack, pick, yes, prompt, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_120 Naboo Security Force", () => {
  it("may disclose Command to give a friendly unit Sentinel", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BIG).WithCardInHandForPlayer(1, Cards.units.sec.nabooSecurityForce).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    const u = g.state.player1.groundArena[0];
    expect(HasSentinel(u.cardId, u.playId, 1)).toBe(true);
  });
  it("offers the same when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.nabooSecurityForce, true, 6).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, MARINE));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(prompt(g)?.helperText).toMatch(/Disclose Command/);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_046").WithCardInHandForPlayer(1, "SEC_120").WithCardInHandForPlayer(1, "SOR_095"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    const u = g.state.player1.groundArena[0];
    expect(HasSentinel(u.cardId, u.playId, 1)).toBe(false);
  });
});
