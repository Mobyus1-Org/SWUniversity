import { describe, it, expect } from "vitest";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { load, MARINE, CSF } = F;
const PICADOR = Cards.units.hmw.geonosianPicador;
const BEAST = Cards.units.token.beast;
const WEAKNESS = Cards.units.token.weakness;

// HMW_199 Geonosian Picador — Cunning/Villainy, cost 3, 2/2 Ground.
//   "When Played: Create a Beast token. Then, give a Weakness token to a friendly unit."
const game = () => load(new GameStateBuilder()
  .MyBase(Cards.bases.common.yellow30HP).MyLeader(Cards.leaders.sor.darthVader)
  .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
  .WithActivePlayer(1)
  .FillResourcesForPlayer(1, MARINE, 8)
  .WithCardInHandForPlayer(1, PICADOR)
  .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF)
  .Build());
const weaknessOn = (u: { upgrades: { cardId: string }[] }) => F.count(u, WEAKNESS);

describe("HMW_199 Geonosian Picador — When Played", () => {
  it("creates exactly one Beast token", async () => {
    const g = game();
    await F.playFromHand(g);
    const mine = g.state.player1.groundArena;
    expect(mine.filter(u => u.cardId === BEAST)).toHaveLength(1);
  });

  it("then offers only FRIENDLY units — the Beast and the Picador included", async () => {
    const g = game();
    await F.playFromHand(g);
    const r = F.prompt(g) as { type: string; fromPlayIds: string[] };
    expect(r.type).toBe("Target");
    const mine = g.state.player1.groundArena.map(u => u.playId).sort();
    expect([...r.fromPlayIds].sort()).toEqual(mine);
    expect(mine).toHaveLength(3); // Marine, Picador, Beast
  });

  it("the Weakness is mandatory and lands on the chosen friendly unit", async () => {
    const g = game();
    await F.playFromHand(g);
    const marine = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    await F.pick(g, [marine.playId]);
    expect(weaknessOn(g.state.player1.groundArena.find(u => u.cardId === MARINE)!)).toBe(1);
    expect(g.state.player1.groundArena.filter(u => u.cardId === BEAST).map(weaknessOn)).toEqual([0]);
    expect(g.state.player2.groundArena.map(weaknessOn)).toEqual([0]);
  });

  it("the new Beast can be the one weakened ('Then' — it already exists)", async () => {
    const g = game();
    await F.playFromHand(g);
    const beast = g.state.player1.groundArena.find(u => u.cardId === BEAST)!;
    await F.pick(g, [beast.playId]);
    expect(weaknessOn(g.state.player1.groundArena.find(u => u.cardId === BEAST)!)).toBe(1);
  });

  it("a Picador weakened by her own ability (2/2 → 1/1) survives", async () => {
    const g = game();
    await F.playFromHand(g);
    const self = g.state.player1.groundArena.find(u => u.cardId === PICADOR)!;
    await F.pick(g, [self.playId]);
    const after = g.state.player1.groundArena.find(u => u.cardId === PICADOR)!;
    expect(F.power(after)).toBe(1);
    expect(F.hp(after)).toBe(1);
  });
});
