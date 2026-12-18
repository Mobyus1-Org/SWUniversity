import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";

// HMW_104 Garnac — Let the Hunt Begin! (Unit, cost 1, 3/1 Ground, unique)
//   "While an opponent controls a <uq> unit, this unit gains Hidden.
//    When Attack Ends: You may attack with another unit."
// No "if this unit survived" — Garnac (3/1) usually dies, and the offer still comes.

const GARNAC = Cards.units.hmw.garnacLetTheHuntBegin;
const UNIQUE = Cards.units.hmw.chewbaccaResourcefulWookiee;  // unique
const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;

const hidden = (g: GameTestAdapter) => {
  const u = g.state.player1.groundArena.find(x => x.cardId === GARNAC)!;
  return HasHidden(u.cardId, u.playId, 1);
};

describe("HMW_104 Garnac — Hidden while an opponent controls a unique unit", () => {
  it("gains Hidden while an opponent controls a unique unit", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, GARNAC).WithGroundUnitForPlayer(2, UNIQUE).Build());
    expect(hidden(g)).toBe(true);
  });

  it("control: not while the opponent's units are all non-unique", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, GARNAC).WithGroundUnitForPlayer(2, MARINE).Build());
    expect(hidden(g)).toBe(false);
  });

  it("control: a unique unit on YOUR side does not count", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, GARNAC).WithGroundUnitForPlayer(1, UNIQUE).Build());
    expect(hidden(g)).toBe(false);
  });
});

describe("HMW_104 Garnac — When Attack Ends: attack with another unit", () => {
  it("offers a second attack even though Garnac died in the first", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, GARNAC).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());

    await g.attackWithGroundUnitAsync(1, 0);
    await pick(g, 1, g.state.player2.groundArena[0].playId); // Garnac (3/1) into the 3/7: he dies
    expect(g.state.player1.groundArena.some(u => u.cardId === GARNAC)).toBe(false);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]); // the Marine only
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.chooseBaseAsync(1, 2);

    expect(g.state.player2.base.damage).toBe(3);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });

  it("when Garnac survives he gets the same offer; declining skips it", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, GARNAC).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.ready).toBe(true);
    expect(g.state.player2.base.damage).toBe(3);
  });

  it("with no other ready unit there is no offer", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, GARNAC).WithGroundUnitForPlayer(1, MARINE, false).Build());

    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);

    expect(prompt(g)).toBeUndefined();
  });
});
