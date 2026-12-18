import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, ids } from "../priority-fixtures";

// LAW_096 Rhydonium Detonation (Event, cost 7, Cunning/Vigilance)
//   "Each player may return a non-leader unit to its owner's hand. Then, defeat all non-leader units."

const BOOM = Cards.events.law.rhydoniumDetonation;
const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const XWING = Cards.units.sor.allianceXWing;

const setup = () => board().WithCardInHandForPlayer(1, BOOM).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).WithSpaceUnitForPlayer(2, XWING);

describe("LAW_096 Rhydonium Detonation", () => {
  it("each player may save one of THEIR units to hand; every other non-leader unit is defeated", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());
    const mineSaved = g.state.player1.groundArena.find(u => u.cardId === CSF)!.playId;
    const theirsSaved = g.state.player2.spaceArena[0].playId;

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect([...(prompt(g)?.fromPlayIds ?? [])].sort()).toEqual(g.state.player1.groundArena.map(u => u.playId).sort()); // my units only
    await pick(g, 1, mineSaved);
    expect(prompt(g)?.type).toBe("Option"); // the opponent's turn to decide
    await g.dispatchAsync(2, "choose-option", { option: "Yes" });
    expect([...(prompt(g)?.fromPlayIds ?? [])].sort()).toEqual([g.state.player2.groundArena[0].playId, theirsSaved].sort());
    await pick(g, 2, theirsSaved);

    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(ids(g.state.player1.hand)).toEqual([CSF]);
    expect(ids(g.state.player2.hand)).toEqual([XWING]);
    expect(ids(g.state.player1.discard)).toContain(MARINE);
    expect(ids(g.state.player2.discard)).toContain(MARINE);
  });

  it("declining both just defeats everything", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);
    await g.dispatchAsync(2, "choose-option", { option: "No" });

    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(g.state.player1.hand).toHaveLength(0);
  });

  it("a leader unit survives the wipe", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, BOOM).MyLeader(Cards.leaders.sor.directorKrennic, true, true)
        .WithGroundUnitForPlayer(1, Cards.leaders.sor.directorKrennic).WithGroundUnitForPlayer(2, MARINE).Build(),
    );

    await g.playCardFromHandAsync(1, 0);
    // Krennic (a leader unit) is not a legal "return" choice and not defeated.
    if (prompt(g)?.type === "Option") await g.chooseNoAsync(1);
    if (prompt(g)?.type === "Option") await g.dispatchAsync(2, "choose-option", { option: "No" });

    expect(g.state.player1.groundArena).toHaveLength(1);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("a player with no non-leader unit is not asked", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOOM).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.chooseNoAsync(1);

    expect(prompt(g)).toBeUndefined();
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
