import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.ash.ddcDefender;
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("ASH_210 DDC Defender", () => {
  it("On Defense: may deal 1 damage to a unit in the arena and exhaust it", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(1, CSF).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)])
      .WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, g.state.player1.groundArena[0].playId);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[1].playId);
    expect(g.state.player2.groundArena.find(u => u.cardId === CSF)).toMatchObject({ damage: 1, ready: false });
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(1, CSF).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)])
      .WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, g.state.player1.groundArena[0].playId);
    await F.decline(g);
    expect(g.state.player1.groundArena[0].damage).toBe(3);
  });
});
