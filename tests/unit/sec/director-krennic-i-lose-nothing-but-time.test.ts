import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes, no, ids } from "../priority-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("SEC_090 Director Krennic", () => {
  const KRENNIC = Cards.units.sec.directorKrennic;
  const build = (top: string) => load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, KRENNIC)
    .WithCardInDeckForPlayer(2, top));
  const hit = (g: ReturnType<typeof load>) =>
    attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
  it("discards from his deck when attacked and may return a unit", async () => {
    const g = build(BIG);
    await hit(g);
    await yes(g, 2);
    expect(ids(g.state.player2.hand)).toEqual([BIG]);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });
  it("may leave it in the discard", async () => {
    const g = build(BIG);
    await hit(g);
    await no(g, 2);
    expect(ids(g.state.player2.discard)).toEqual([BIG]);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });
  it("keeps a non-unit in the discard without asking", async () => {
    const g = build(Cards.events.lof.rampage);
    await hit(g);
    expect(ids(g.state.player2.discard)).toEqual([Cards.events.lof.rampage]);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });
  it("has Sentinel", () => {
    const g = build(BIG);
    const k = g.state.player2.groundArena[0];
    expect(HasSentinel(k.cardId, k.playId, 2)).toBe(true);
  });
});
