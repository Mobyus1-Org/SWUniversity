import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, pick, prompt, MARINE, CSF, XWING } = F;

// LAW_163 The Sarlacc of Carkoon — Horror of the Dune Sea: 8/9 Ground, cost 8. "On Attack: Put a unit from
// your discard pile on the bottom of your deck. Deal damage equal to that unit's power to an enemy ground unit."
const SARLACC = Cards.units.law.sarlaccOfCarkoon;
const inDiscard = (cardId: string, playId: string) => ({ cardId, playId, owner: 1 as const, controller: 1 as const, turnDiscarded: 1, discardEffect: "" } as never);

describe("LAW_163 The Sarlacc of Carkoon", () => {
  it("puts the chosen discard unit on the BOTTOM of your deck and deals its power to an enemy ground unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, SARLACC).WithGroundUnitForPlayer(2, CSF).WithCardInDeckForPlayer(1, XWING).Build());
    g.state.player1.discard.push(inDiscard(MARINE, "d1"));
    await attackBase(g, 0);
    await pick(g, ["d1"]);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.discard.some(c => c.playId === "d1")).toBe(false);
    expect(g.state.player1.deck[0].cardId).toBe(MARINE); // index 0 is the bottom
    expect(g.state.player2.groundArena[0].damage).toBe(3); // a Battlefield Marine's power
  });

  it("the damage equals THAT unit's power: a 4-power card deals 4", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, SARLACC).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player1.discard.push(inDiscard(Cards.units.sor.swoopRacer, "d1")); // 4/3
    await attackBase(g, 0);
    await pick(g, ["d1"]);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(4);
  });

  it("only UNITS in the discard are offered (an event is not)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, SARLACC).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player1.discard.push(inDiscard(Cards.events.sor.vanquish, "e1"), inDiscard(MARINE, "d1"));
    await attackBase(g, 0);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual(["d1"]);
  });

  it("the target must be an enemy GROUND unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, SARLACC).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player1.discard.push(inDiscard(MARINE, "d1"));
    await attackBase(g, 0);
    await pick(g, ["d1"]);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("control: with no unit in the discard there is no prompt", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, SARLACC).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0);
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("with no enemy ground unit the card still goes to the deck bottom", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, SARLACC).Build());
    g.state.player1.discard.push(inDiscard(MARINE, "d1"));
    await attackBase(g, 0);
    await pick(g, ["d1"]);
    expect(g.state.player1.deck[0].cardId).toBe(MARINE);
    expect(prompt(g)).toBeNull();
  });
});
