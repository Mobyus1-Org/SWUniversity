import { describe, it, expect } from "vitest";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { CardText, CardType, GetAllCardIds } from "@/server/engine/card-db/generated";
import { legalMoves } from "@/server/engine/legal-moves";
import { Cards } from "../../card-helpers";

// Every leader that prints "If you control N or more resources, deploy this leader" must be
// deployable at N and not at N - 1.

const MARINE = Cards.units.sor.battlefieldMarine;

const printed = GetAllCardIds()
  .filter(id => CardType(id) === "Leader")
  .map(id => ({ id, needs: Number(CardText(id)?.match(/If you control (\d+) or more resources, deploy/)?.[1]) }))
  .filter(leader => leader.needs > 0);

function canDeploy(leaderId: string, resources: number): boolean {
  const game = new GameStateBuilder()
    .MyBase(Cards.bases.common.green30HP)
    .MyLeader(leaderId)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.grandMoffTarkin)
    .WithActivePlayer(1)
    .FillResourcesForPlayer(1, MARINE, resources)
    // Bail Organa's deploy also discards two cards.
    .WithCardInHandForPlayer(1, MARINE)
    .WithCardInHandForPlayer(1, MARINE)
    .Build();
  return legalMoves(game, 1, null).some(move => "deployLeader" in move.dispatchData);
}

describe("leader deploy thresholds", () => {
  it("opens each leader's deploy at exactly the printed resource count", () => {
    expect(printed.length).toBeGreaterThan(100);
    const wrong = printed
      .map(({ id, needs }) => ({ id, needs, early: canDeploy(id, needs - 1), onTime: canDeploy(id, needs) }))
      .filter(result => result.early || !result.onTime);
    expect(wrong).toEqual([]);
  });
});
