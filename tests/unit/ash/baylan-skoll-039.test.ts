import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ash.baylanSkoll;
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { DealDamageToBase, UpgradeLeavesPlay } from "@/server/engine/core-functions";

describe("ASH_039 Baylan Skoll", () => {
  it("rewards an enemy base damaged and a friendly upgrade defeated this phase", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    DealDamageToBase(g.state, 2, 1, 1);
    UpgradeLeavesPlay(g.state, GameStateBuilder.Upgrade(Cards.upgrades.sor.academyTraining, 1), []);
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("does nothing otherwise", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeUndefined();
  });
});
