import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.jtl.grimValor;
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("JTL_073 Grim Valor", () => {
  it("grants: When Defeated, you may exhaust a unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE, true, 2).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)])
      .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, Cards.units.sec.imperialDarkTrooper));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[1].playId);
    expect(g.state.player2.groundArena[1].ready).toBe(false);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE, true, 2).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(C, 1)])
      .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, Cards.units.sec.imperialDarkTrooper));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await F.decline(g);
    expect(g.state.player2.groundArena[1].ready).toBe(true);
  });
});
