import { describe, it, expect } from "vitest";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { load, MARINE, CSF } = F;
const KRR = Cards.units.hmw.krrsantanSanto;
const XWING = F.XWING;

// HMW_046 Krrsantan — Santo: Command/Aggression, cost 4, 4/4 Ground.
//   "When Played: You may deal damage equal to the number of resources you control minus 3 to a
//    ground unit."
// Resources controlled = ready AND exhausted, counted after the cost was paid.
function game(resources: number) {
  return load(new GameStateBuilder()
    .MyBase(Cards.bases.common.green30HP).MyLeader(Cards.leaders.sor.darthVader)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1)
    .FillResourcesForPlayer(1, MARINE, resources)
    .WithCardInHandForPlayer(1, KRR)
    .WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, XWING)
    .Build());
}

describe("HMW_046 Krrsantan — Santo", () => {
  it("deals (resources − 3) damage to the chosen ground unit", async () => {
    const g = game(8);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(5);
  });

  it("scales with the resource count", async () => {
    const g = game(9);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(6);
  });

  it("only ground units are legal — not space units", async () => {
    const g = game(8);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    const r = F.prompt(g) as { fromPlayIds: string[] };
    expect(r.fromPlayIds).toContain(g.state.player2.groundArena[0].playId);
    expect(r.fromPlayIds).not.toContain(g.state.player2.spaceArena[0].playId);
  });

  it("friendly ground units are legal too (Krrsantan can hit himself)", async () => {
    const g = game(8);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    const r = F.prompt(g) as { fromPlayIds: string[] };
    expect(r.fromPlayIds).toContain(g.state.player1.groundArena[0].playId);
  });

  it("may be declined", async () => {
    const g = game(8);
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("with exactly 4 resources (the cost) the damage is 1", async () => {
    const g = game(4);
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("damage that kills the target defeats it", async () => {
    const g = game(11); // 8 damage vs CSF's 7 HP
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
