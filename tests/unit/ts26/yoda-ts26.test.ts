import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { board, load, attack, ids } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TS26_14 Yoda", () => {
  const spent = async (resources: number) => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.ts26.yoda));
    g.state.player1.resources = g.state.player1.resources.slice(0, resources);
    await g.playCardFromHandAsync(1, 0);
    return g.state.player1.resources.filter(r => !r.ready).length;
  };
  it("costs 2 less with 7 or more resources", async () => {
    const cheap = await spent(14);
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.ts26.yoda));
    g.state.player1.resources = g.state.player1.resources.slice(0, 7);
    await g.playCardFromHandAsync(1, 0);
    expect(g.state.player1.resources.filter(r => !r.ready).length).toBe(cheap);
    expect(cheap).toBe(7);
  });
  it("creates a Clone Trooper with Sentinel when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.ts26.yoda));
    await g.playCardFromHandAsync(1, 0);
    const clone = g.state.player1.groundArena.find(u => u.cardId === "TWI_T02")!;
    expect(HasSentinel(clone.cardId, clone.playId, 1)).toBe(true);
  });
  it("does so again when defeated", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.ts26.yoda, true, 3).WithGroundUnitForPlayer(2, BIG, true));
    g.state.player2.groundArena[0].damage = 0;
    g.state.player1.groundArena[0].damage = 3;
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player1.groundArena)).toEqual(["TWI_T02"]);
  });
});
