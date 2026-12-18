import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt } from "../priority-fixtures";

// HMW_136 Lifetree Caravan (Unit, cost 3, 2/1 Ground, Command, Ewok)
//   "When Played: If you control 3 or more units (including this one), you may resource the top
//    card of your deck."

const CARAVAN = Cards.units.hmw.lifetreeCaravan;
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;

describe("HMW_136 Lifetree Caravan", () => {
  it("with 3 units (itself included) offers the resource; accepting resources the top card exhausted", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, CARAVAN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE)
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, WAMPA).Build(),
    );
    const before = g.state.player1.resources.length;

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);

    expect(g.state.player1.resources).toHaveLength(before + 1);
    const added = g.state.player1.resources[before];
    expect(added.cardId).toBe(WAMPA);
    expect(added.ready).toBe(false);
  });

  it("declining resources nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, CARAVAN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE)
        .WithCardInDeckForPlayer(1, WAMPA).Build(),
    );
    const before = g.state.player1.resources.length;

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player1.resources).toHaveLength(before);
    expect(g.state.player1.deck).toHaveLength(1);
  });

  it("with only 2 units (itself included) there is no offer", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, CARAVAN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE)
        .WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(1, WAMPA).Build(),
    );

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined(); // enemy units do not count
  });
});
