import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
const { load, MARINE, CSF } = F;
const CELL = Cards.units.hmw.soaringCanCell;

// HMW_131 Soaring Can-Cell — Command, cost 2, 1/4 Ground Creature.
//   "Raid 1 / While you control a Kashyyyk base, this unit gains Ambush."
function game(base: string, hand = false) {
  const b = new GameStateBuilder()
    .MyBase(base).MyLeader(Cards.leaders.sor.darthVader)
    .TheirBase(Cards.bases.common.green30HP).TheirLeader(Cards.leaders.sor.sabineWren)
    .WithActivePlayer(1).FillResourcesForPlayer(1, MARINE, 14)
    .WithGroundUnitForPlayer(2, CSF);
  return load((hand ? b.WithCardInHandForPlayer(1, CELL) : b.WithGroundUnitForPlayer(1, CELL)).Build());
}

describe("HMW_131 Soaring Can-Cell", () => {
  it("Raid 1: attacking the base deals 1 + 1", async () => {
    const g = game(Cards.bases.common.green30HP);
    const cell = g.state.player1.groundArena[0];
    expect(RaidAmount(CELL, cell.playId, 1)).toBe(1);
    await F.attackBase(g, 0);
    expect(g.state.player2.base.damage).toBe(2);
  });

  it("has no Ambush without a Kashyyyk base", () => {
    const g = game(Cards.bases.common.green30HP);
    const cell = g.state.player1.groundArena[0];
    expect(HasAmbush(CELL, cell.playId, "Hand", 1)).toBe(false);
  });

  it("has Ambush with a Kashyyyk base", () => {
    const g = game(Cards.bases.hmw.kachirho);
    const cell = g.state.player1.groundArena[0];
    expect(HasAmbush(CELL, cell.playId, "Hand", 1)).toBe(true);
  });

  it("with a Kashyyyk base, playing it offers the Ambush attack", async () => {
    const g = game(Cards.bases.hmw.kachirho, true);
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
  });

  it("without a Kashyyyk base, playing it offers nothing", async () => {
    const g = game(Cards.bases.common.green30HP, true);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});
