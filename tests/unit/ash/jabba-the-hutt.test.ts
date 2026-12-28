import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ash.jabbaTheHutt;
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("ASH_042 Jabba the Hutt", () => {
  it("returns your upgrade and lets you replay it free", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 1)]));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player1.groundArena[0].upgrades[0].playId!);
    const spent = g.state.player1.resources.filter(r => !r.ready).length;
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
    expect(g.state.player1.resources.filter(r => !r.ready)).toHaveLength(spent);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 1)]));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
  });
});
