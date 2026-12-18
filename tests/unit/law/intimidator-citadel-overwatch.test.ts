import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import { prompt, pick, ids } from "../priority-fixtures";

// LAW_140 Intimidator — Citadel Overwatch (Unit, cost 11, 11/11 Space, unique)
//   "When Played: Return any number of friendly resources to their owners' hands. For each
//    resource returned this way, create a Credit token."

const INTIMIDATOR = Cards.units.law.intimidatorCitadelOverwatch;
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;

const credits = (g: GameTestAdapter) => g.state.player1.supplemental.creditTokens ?? 0;

function setup() {
  return new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, 20) // plenty left over after the 11-cost (+ aspect) play
    .WithCardInHandForPlayer(1, INTIMIDATOR)
    .WithActivePlayer(1);
}

describe("LAW_140 Intimidator — Citadel Overwatch", () => {
  it("each resource returned (one at a time, as many as you like) makes a Credit token", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());
    const before = g.state.player1.resources.length;

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    await pick(g, 1, g.state.player1.resources[0].playId);
    expect(prompt(g)?.type).toBe("Option"); // offered again
    await g.chooseYesAsync(1);
    await pick(g, 1, g.state.player1.resources[0].playId);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseNoAsync(1); // done

    expect(g.state.player1.resources).toHaveLength(before - 2);
    expect(ids(g.state.player1.hand)).toEqual([MARINE, MARINE]);
    expect(credits(g)).toBe(2);
  });

  it("returning none is fine — no Credit tokens", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());
    const before = g.state.player1.resources.length;

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player1.resources).toHaveLength(before);
    expect(credits(g)).toBe(0);
  });

  it("a stolen resource returns to its OWNER's hand, and its controller still gets the Credit", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().FillResourcesForPlayer(1, WAMPA, 1, true, 1, true).Build());
    const stolen = g.state.player1.resources[g.state.player1.resources.length - 1];
    stolen.owner = 2;
    stolen.stolen = true;

    await g.playCardFromHandAsync(1, 0);
    await g.chooseYesAsync(1);
    await pick(g, 1, stolen.playId);
    await g.chooseNoAsync(1);

    expect(ids(g.state.player2.hand)).toEqual([WAMPA]);
    expect(credits(g)).toBe(1);
  });

  it("the offer ends on its own once no resource is left", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());
    // Leave exactly one resource after paying.
    await g.playCardFromHandAsync(1, 0);
    g.state.player1.resources.splice(1);
    await g.chooseYesAsync(1);
    await pick(g, 1, g.state.player1.resources[0].playId);

    expect(prompt(g)).toBeUndefined();
    expect(credits(g)).toBe(1);
  });
});
