import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { playCost } from "@/server/engine/card-playability";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { board, prompt, ids } from "../priority-fixtures";

// LAW_066 Tear This Ship Apart (Event, cost 7, Command/Cunning/Villainy)
//   "Look at all of an opponent's resources. You may play 1 of those cards for free. If you do,
//    that opponent resources the top card of their deck."

const TEAR = Cards.events.law.tearThisShipApart;
const MARINE = Cards.units.sor.battlefieldMarine;
const WAMPA = Cards.units.sor.wampa;
const XWING = Cards.units.sor.allianceXWing;
const SPACER = Cards.units.sor.cartelSpacer;

const setup = () => board().WithCardInHandForPlayer(1, TEAR);

describe("LAW_066 Tear This Ship Apart", () => {
  it("lists every opposing resource by name; the chosen card is played for free under YOUR control", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().FillResourcesForPlayer(2, WAMPA, 1).Build()); // P2 now has 14 Marines + a Wampa
    const wampa = g.state.player2.resources.find(r => r.cardId === WAMPA)!;
    const readyBefore = g.state.player1.resources.filter(r => r.ready).length;
    const price = playCost(g.state, 1, TEAR);

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    const offered = prompt(g)?.options ?? [];
    expect(offered).toContain(wampa.playId);
    expect(offered).toContain("none");
    await g.chooseOptionAsync(1, wampa.playId);

    expect(ids(g.state.player1.groundArena)).toEqual([WAMPA]);
    expect(g.state.player1.groundArena[0].owner).toBe(2); // it still belongs to the opponent
    expect(g.state.player1.groundArena[0].controller).toBe(1);
    expect(g.state.player2.resources.find(r => r.playId === wampa.playId)).toBeUndefined();
    // Only Tear This Ship Apart itself was paid for.
    expect(readyBefore - g.state.player1.resources.filter(r => r.ready).length).toBe(price);
  });

  it("then the opponent resources the top card of THEIR deck", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().FillResourcesForPlayer(2, WAMPA, 1).WithCardInDeckForPlayer(2, XWING).WithCardInDeckForPlayer(2, SPACER).Build());
    const before = g.state.player2.resources.length;
    const wampa = g.state.player2.resources.find(r => r.cardId === WAMPA)!;

    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, wampa.playId);

    expect(g.state.player2.resources).toHaveLength(before); // one out, one in
    expect(g.state.player2.resources[g.state.player2.resources.length - 1].cardId).toBe(SPACER); // the top card
    expect(ids(g.state.player2.deck)).toEqual([XWING]);
  });

  it("playing none leaves everything alone — and the opponent resources nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithCardInDeckForPlayer(2, XWING).Build());
    const before = g.state.player2.resources.length;

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseOptionAsync(1, "none");

    expect(g.state.player2.resources).toHaveLength(before);
    expect(g.state.player2.deck).toHaveLength(1);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("with no opposing resources there is nothing to look at", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(new GameStateBuilder()
      .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.directorKrennic)
      .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
      .FillResourcesForPlayer(1, MARINE, 14).WithActivePlayer(1).WithCardInHandForPlayer(1, TEAR).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });
});
