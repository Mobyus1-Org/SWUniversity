import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { board, load, attack, pick, yes, decline } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_248 B2EMO", () => {
  it("may disclose Heroism Heroism to give a unit Sentinel on attack", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.b2emo).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 1);
    await pick(g, 1, g.state.player1.groundArena[1].playId);
    const u = g.state.player1.groundArena[1];
    expect(HasSentinel(u.cardId, u.playId, 1)).toBe(true);
  });
  it("has Restore 1", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 5).WithGroundUnitForPlayer(1, Cards.units.sec.b2emo));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(4);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SEC_248").WithGroundUnitForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "SOR_095").WithCardInHandForPlayer(1, "SOR_046"));
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await decline(g);
    const u = g.state.player1.groundArena[1];
    expect(HasSentinel(u.cardId, u.playId, 1)).toBe(false);
  });
});
