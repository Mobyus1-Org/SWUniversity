import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.ash.reforge;
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("ASH_090 Reforge", () => {
  it("swaps an upgrade for one from the top 8", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 1)])
      .WithCardInDeckForPlayer(1, Cards.upgrades.ash.bladeOfTalzin));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].upgrades[0].playId!);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.upgrades.ash.bladeOfTalzin));
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(F.upgradeIds(g.state.player1.groundArena[0])).toEqual([Cards.upgrades.ash.bladeOfTalzin]);
  });
});
