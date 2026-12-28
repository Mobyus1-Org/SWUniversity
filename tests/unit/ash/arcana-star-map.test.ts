import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.ash.arcanaStarMap;
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { searchDeck } from "@/server/engine/core-functions";

describe("ASH_084 Arcana Star Map", () => {
  it("doubles the cards a search by its controller looks at", () => {
    const b = F.board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)]);
    for (let i = 0; i < 8; i++) b.WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(2, CSF);
    F.load(b);
    expect(searchDeck(MARINE, 1, 3, "draw")?.topCards).toHaveLength(6);
    expect(searchDeck(MARINE, 2, 3, "draw")?.topCards).toHaveLength(3);
  });
});
