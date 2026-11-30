import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { load, MARINE } = F;
import { GameStateBuilder } from "@/server/engine/game-state-builder";
const OP = Cards.events.hmw.rebelOperation;
const GUNGAN = Cards.units.hmw.grandArmyMarine; // Gungan Trooper — not a Rebel

// HMW_173 Rebel Operation — Aggression/Heroism, cost 4, Event. "This card costs 1 resource less to
// play for each friendly Rebel unit and leader. Draw 2 cards."
// Luke (Vigilance/Heroism, Rebel) + a red (Aggression) base covers both aspects: no penalty.
function game(leader: string, units: string[], deckSize = 5) {
  let b = new GameStateBuilder()
    .MyBase(Cards.bases.common.red30HP).MyLeader(leader)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1).FillResourcesForPlayer(1, MARINE, 8)
    .WithCardInHandForPlayer(1, OP);
  for (const u of units) b = b.WithGroundUnitForPlayer(1, u);
  for (let i = 0; i < deckSize; i++) b = b.WithCardInDeckForPlayer(1, MARINE);
  return load(b.Build());
}
const spent = (g: ReturnType<typeof load>) => g.state.player1.resources.filter(r => !r.ready).length;
const LUKE = Cards.leaders.sor.lukeSkywalker; // Rebel

describe("HMW_173 Rebel Operation", () => {
  it("a Rebel LEADER alone discounts it by 1", async () => {
    const g = game(LUKE, []);
    await F.playFromHand(g);
    expect(spent(g)).toBe(3);
  });

  it("each friendly Rebel UNIT discounts it by a further 1", async () => {
    const g = game(LUKE, [MARINE, MARINE]);
    await F.playFromHand(g);
    expect(spent(g)).toBe(1);
  });

  it("non-Rebel units add nothing", async () => {
    const g = game(LUKE, [GUNGAN, GUNGAN]);
    await F.playFromHand(g);
    expect(spent(g)).toBe(3);
  });

  it("never costs less than 0", async () => {
    const g = game(LUKE, [MARINE, MARINE, MARINE, MARINE]);
    await F.playFromHand(g);
    expect(spent(g)).toBe(0);
  });

  it("enemy Rebels do not count", async () => {
    const b = new GameStateBuilder()
      .MyBase(Cards.bases.common.red30HP).MyLeader(LUKE)
      .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
      .WithActivePlayer(1).FillResourcesForPlayer(1, MARINE, 8)
      .WithCardInHandForPlayer(1, OP).WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE);
    const g = load(b.Build());
    await F.playFromHand(g);
    expect(spent(g)).toBe(3);
  });

  it("a non-Rebel leader gives no discount (Vader: +2 Heroism penalty, so 6)", async () => {
    const g = game(Cards.leaders.sor.darthVader, []);
    await F.playFromHand(g);
    expect(spent(g)).toBe(6);
  });

  it("draws 2 cards", async () => {
    const g = game(LUKE, []);
    const before = g.state.player1.hand.length;
    await F.playFromHand(g);
    expect(g.state.player1.hand.length).toBe(before - 1 + 2);
    expect(g.state.player1.deck.length).toBe(3);
  });
});
