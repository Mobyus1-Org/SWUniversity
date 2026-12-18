import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, ids } from "../priority-fixtures";

// IC27_179 Morgan Elsbeth — Tales Based on Truths (Unit, cost 2, 1/5 Ground, unique)
//   "On Attack: Reveal the top card of your deck. If it costs 6 or more, draw it. Otherwise,
//    discard it."

const MORGAN = Cards.units.ic27.morganElsbethTalesBasedOnTruths;
const CHEAP = Cards.units.sor.battlefieldMarine; // cost 2
const SIX = Cards.units.hmw.kingGrakchawwaa;     // cost 6
const FIVE = Cards.units.hmw.aggrocrab;          // cost 5

async function attack(g: GameTestAdapter) {
  await g.attackWithGroundUnitAsync(1, 0);
  await g.chooseBaseAsync(1, 2);
}
const setup = () => board().WithGroundUnitForPlayer(1, MORGAN);

describe("IC27_179 Morgan Elsbeth — Tales Based on Truths", () => {
  it("a top card costing 6 or more is drawn", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(1, CHEAP).WithCardInDeckForPlayer(1, SIX).Build());

    await attack(g);

    expect(prompt(g)).toBeUndefined();
    expect(ids(g.state.player1.hand)).toEqual([SIX]);
    expect(g.state.player1.discard).toHaveLength(0);
    expect(ids(g.state.player1.deck)).toEqual([CHEAP]);
  });

  it("a top card costing 5 or less is discarded instead (5 is the boundary)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(1, CHEAP).WithCardInDeckForPlayer(1, FIVE).Build());

    await attack(g);

    expect(g.state.player1.hand).toHaveLength(0);
    expect(ids(g.state.player1.discard)).toEqual([FIVE]);
  });

  it("an empty deck does nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await attack(g);

    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.discard).toHaveLength(0);
    expect(g.state.player2.base.damage).toBe(1); // the attack still landed
  });

  it("only On Attack: being played does not reveal anything", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, MORGAN).WithCardInDeckForPlayer(1, SIX).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player1.deck).toHaveLength(1);
  });
});
