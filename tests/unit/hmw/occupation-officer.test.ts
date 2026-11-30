import { describe, it, expect } from "vitest";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { load, MARINE, CSF } = F;
const OFFICER = Cards.units.hmw.occupationOfficer;
const WEAKNESS = Cards.units.token.weakness;

// HMW_242 Occupation Officer — Villainy, cost 2, 3/2 Ground.
//   "When Played: If you control 6 or more resources, you may give a Weakness token to a unit."
// Darth Vader (Villainy) keeps the cost at exactly 2. The count is of resources CONTROLLED, so an
// exhausted resource still counts — and paying for the Officer exhausts two before it resolves.
function game(resources: number) {
  return load(new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP).MyLeader(Cards.leaders.sor.darthVader)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1)
    .FillResourcesForPlayer(1, MARINE, resources)
    .WithCardInHandForPlayer(1, OFFICER)
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF)
    .Build());
}
const weaknesses = (g: ReturnType<typeof game>) =>
  [...g.state.player1.groundArena, ...g.state.player2.groundArena].reduce((n, u) => n + F.count(u, WEAKNESS), 0);

describe("HMW_242 Occupation Officer — When Played", () => {
  it("with 6 resources, may give a Weakness token to an enemy unit", async () => {
    const g = game(6);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(F.count(g.state.player2.groundArena[0], WEAKNESS)).toBe(1);
    expect(weaknesses(g)).toBe(1);
  });

  it("any unit is legal — friendly ones and the Officer herself included", async () => {
    const g = game(7);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    const r = F.prompt(g) as { fromPlayIds: string[] };
    expect(r.fromPlayIds).toHaveLength(3); // friendly Marine, the Officer, the enemy CSF
  });

  it("may be declined", async () => {
    const g = game(6);
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(weaknesses(g)).toBe(0);
    expect(g.state.player1.groundArena.some(u => u.cardId === OFFICER)).toBe(true);
  });

  it("with only 5 resources there is no offer at all", async () => {
    const g = game(5);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(weaknesses(g)).toBe(0);
    expect(g.state.player1.groundArena.some(u => u.cardId === OFFICER)).toBe(true);
  });
});
