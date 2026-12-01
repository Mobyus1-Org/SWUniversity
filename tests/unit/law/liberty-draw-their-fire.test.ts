import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, playFromHand, attackBase, pick, prompt, up, count, XP, MARINE, CSF, XWING } = F;

// LAW_224 Liberty — Draw Their Fire!: 9/7 Space, cost 8. "Sentinel. When Played/On Attack: Exhaust an enemy unit
// and return all upgrades on it that cost 4 or less to their owners' hands."
const LIBERTY = Cards.units.law.libertyDrawTheirFire;
const RESILIENT = Cards.upgrades.sor.resilient;   // cost 1
const FULCRUM = Cards.upgrades.law.fulcrum;        // cost 5

describe("LAW_224 Liberty (Draw Their Fire!)", () => {
  it("exhausts the chosen enemy unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LIBERTY).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].ready = true;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("returns its upgrades costing 4 or less to their OWNERS' hands, and keeps the pricey ones", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LIBERTY).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(RESILIENT, 2), up(FULCRUM, 2));
    const handBefore = g.state.player2.hand.length;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].upgrades.map(u => u.cardId)).toEqual([FULCRUM]);
    expect(g.state.player2.hand.length).toBe(handBefore + 1);
    expect(g.state.player2.hand.some(c => c.cardId === RESILIENT)).toBe(true);
  });

  it("an upgrade on the enemy unit that I own goes back to MY hand", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LIBERTY).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(RESILIENT, 1));
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.hand.some(c => c.cardId === RESILIENT)).toBe(true);
  });

  it("token upgrades (0 cost) are removed, not returned", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LIBERTY).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].upgrades.push(up(XP, 2));
    const handBefore = g.state.player2.hand.length;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(count(g.state.player2.groundArena[0], XP)).toBe(0);
    expect(g.state.player2.hand.length).toBe(handBefore);
  });

  it("losing a +HP upgrade can defeat a damaged host", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LIBERTY).WithGroundUnitForPlayer(2, MARINE).Build());
    g.state.player2.groundArena[0].upgrades.push(up(RESILIENT, 2)); // +0/+3
    g.state.player2.groundArena[0].damage = 4;
    await playFromHand(g, 0);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("only ENEMY units are offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LIBERTY).WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player2.spaceArena[0].playId]);
  });

  it("On Attack: the same", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, LIBERTY).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player2.groundArena[0].ready = true;
    await attackBase(g, 0, "space");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("Sentinel is registered", () => {
    expect(HasSentinel(LIBERTY)).toBe(true);
  });
});
