import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.quiGonJinn;

describe("LAW_237 Qui-Gon Jinn", () => {
  it("discards one of the top 3 and reorders the rest", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C)
      .WithCardInDeckForPlayer(1, Cards.units.sor.obiWanKenobi).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "0"); // discard the top card (the Marine)
    await g.chooseOptionAsync(1, "1"); // the second card left (SOR_049) goes on top
    expect(F.ids(g.state.player1.discard)).toEqual([MARINE]);
    expect(F.ids(g.state.player1.deck)).toEqual([CSF, Cards.units.sor.obiWanKenobi]);
  });

  it("On Attack: may discard nothing, then the attack lands", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(1, "none");
    await g.chooseOptionAsync(1, "0");
    expect(F.ids(g.state.player1.deck)).toEqual([CSF, MARINE]);
    expect(g.state.player2.base.damage).toBe(3);
  });

  it("When Played: may leave the order as it was", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, "none");
    await g.chooseOptionAsync(1, "0");
    expect(F.ids(g.state.player1.deck)).toEqual([CSF, MARINE]);
    expect(g.state.player1.discard).toHaveLength(0);
  });
});
