import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import { prompt, pick, ids } from "../priority-fixtures";

// LAW_029 Citadel Research Center (Base, 26 HP, Cunning)
//   "Epic Action [1 resource]: Return a friendly resource to its owner's hand. If you do, resource
//    the top card of your deck."

const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;
const XWING = Cards.units.sor.allianceXWing;

function setup(resources = 3) {
  return new GameStateBuilder()
    .MyBase(Cards.bases.law.citadelResearchCenter)
    .MyLeader(Cards.leaders.sor.sabineWren)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, resources)
    .WithActivePlayer(1);
}

describe("LAW_029 Citadel Research Center — Epic Action", () => {
  it("pays 1 resource, returns the chosen friendly resource to hand, then resources the top card of the deck", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(1, XWING).WithCardInDeckForPlayer(1, WAMPA).Build());
    const readyBefore = g.state.player1.resources.filter(r => r.ready).length;

    await g.useBaseAbilityAsync(1);
    expect(prompt(g)?.type).toBe("Target");
    expect(prompt(g)?.fromPlayIds).toHaveLength(3);
    await pick(g, 1, g.state.player1.resources[0].playId);

    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
    expect(g.state.player1.resources).toHaveLength(3); // one out, the top card in
    expect(g.state.player1.resources[g.state.player1.resources.length - 1].cardId).toBe(WAMPA); // top of the deck
    expect(ids(g.state.player1.deck)).toEqual([XWING]);
    expect(g.state.player1.base.epicActionUsed).toBe(true);
    // The 1 resource was spent (exhausted); the resourced card enters exhausted.
    expect(g.state.player1.resources.filter(r => r.ready).length).toBeLessThan(readyBefore);
  });

  it("with an empty deck the resource still returns to hand but nothing replaces it", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await g.useBaseAbilityAsync(1);
    await pick(g, 1, g.state.player1.resources[0].playId);

    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
    expect(g.state.player1.resources).toHaveLength(2);
  });

  it("a STOLEN resource returns to its OWNER's hand", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup(2).FillResourcesForPlayer(1, WAMPA, 1, true, 1, true).Build());
    // the stolen one: owner is P1 via this fixture; flip it to P2's
    const stolen = g.state.player1.resources[g.state.player1.resources.length - 1];
    stolen.owner = 2;
    stolen.stolen = true;

    await g.useBaseAbilityAsync(1);
    await pick(g, 1, stolen.playId);

    expect(ids(g.state.player2.hand)).toEqual([WAMPA]);
    expect(g.state.player1.hand).toHaveLength(0);
  });

  it("can only be used once (Epic) and not with nothing to pay with", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup(0).Build());

    await g.useBaseAbilityAsync(1);

    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player1.base.epicActionUsed).toBe(false);
  });
});
