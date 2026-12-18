import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { board } from "../priority-fixtures";
import { playCost } from "@/server/engine/card-playability";

// HMW_184 Aggrocrab (Unit, cost 5, 6/4 Ground, Aggression)
//   "While you have the initiative, this unit costs 1 resource less to play."
// Aggression is not among Krennic's aspects, so the aspect penalty applies in every case below;
// the DIFFERENCE between the two initiative states is what the card controls.

const CRAB = Cards.units.hmw.aggrocrab;

describe("HMW_184 Aggrocrab", () => {
  it("costs 1 less while you have the initiative", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithInitiativePlayerBeing(2).Build());
    const without = playCost(g.state, 1, CRAB);

    const h = new GameTestAdapter();
    h.loadNewState(board().WithInitiativePlayerBeing(1).Build());
    expect(playCost(h.state, 1, CRAB)).toBe(without - 1);
  });

  it("control: the OPPONENT having the initiative gives no discount", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithInitiativePlayerBeing(2).Build());
    const h = new GameTestAdapter();
    h.loadNewState(board().WithInitiativePlayerBeing(1).Build());

    expect(playCost(g.state, 1, CRAB)).toBe(playCost(h.state, 1, CRAB) + 1);
  });

  it("the discount is real money: playable with exactly the discounted cost in resources", async () => {
    const base = new GameTestAdapter();
    base.loadNewState(board().WithInitiativePlayerBeing(1).Build());
    const price = playCost(base.state, 1, CRAB);

    const g = new GameTestAdapter();
    g.loadNewState(
      new GameStateBuilder()
        .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
        .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
        .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, price)
        .WithInitiativePlayerBeing(1).WithActivePlayer(1)
        .WithCardInHandForPlayer(1, CRAB).Build(),
    );

    await g.playCardFromHandAsync(1, 0);

    expect(g.state.player1.groundArena.map(u => u.cardId)).toEqual([CRAB]);
  });
});
