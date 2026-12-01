import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, MARINE, CSF } = F;

// LAW_080 Luke Skywalker — Profit or Be Destroyed: 9/7 Ground, cost 7.
// "When Played: An opponent chooses one: They create a Credit token. Ready this unit. / You may deal 5
//  damage to a unit."
const LUKE = Cards.units.law.lukeSkywalkerProfitOrBeDestroyed;

describe("LAW_080 Luke Skywalker (Profit or Be Destroyed)", () => {
  it("the OPPONENT answers the choice", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LUKE).Build());
    await playFromHand(g, 0);
    const needed = prompt(g) as { type: string; options?: string[] };
    expect(needed.type).toBe("Option");
    expect(needed.options).toEqual(["credit", "damage"]);
    expect(g.lastDispatchResponse?.resolutionNeeded).toBeTruthy();
  });

  it("choice 1: the opponent creates a Credit token and Luke readies", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LUKE).Build());
    await playFromHand(g, 0);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    await g.dispatchAsync(2, "choose-option", { option: "credit" });
    expect(g.state.player2.supplemental.creditTokens).toBe(1);
    expect(g.state.player1.supplemental.creditTokens ?? 0).toBe(0);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });

  it("choice 2: YOU may deal 5 damage to a unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LUKE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(2, "choose-option", { option: "damage" });
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(5);
    expect(g.state.player2.supplemental.creditTokens ?? 0).toBe(0);
    expect(g.state.player1.groundArena[0].ready).toBe(false); // no ready on this branch
  });

  it("choice 2 is optional ('you may'): declining deals nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LUKE).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(2, "choose-option", { option: "damage" });
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("the 5 damage may go to ANY unit, including a friendly one", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LUKE).WithGroundUnitForPlayer(1, MARINE).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(2, "choose-option", { option: "damage" });
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)).toBeUndefined(); // 5 ≥ 3 HP
  });
});
