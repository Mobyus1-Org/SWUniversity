import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.law.watchful;
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("LAW_125 Watchful", () => {
  it("On Attack: may bottom the top card of a deck", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)])
      .WithCardInDeckForPlayer(2, CSF).WithCardInDeckForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(1, "2");
    await g.chooseOptionAsync(1, "bottom");
    expect(F.ids(g.state.player2.deck)).toEqual([MARINE, CSF]);
    expect(g.state.player2.base.damage).toBeGreaterThan(0);
  });
});
