import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
const { board, load } = F;
const TROUBLEMAKER = Cards.units.hmw.villageTroublemaker;
const ENDOR = Cards.bases.hmw.shieldGeneratorComplex;

function keywords(myBase: string, theirBase: string = Cards.bases.common.green30HP) {
  const g = load(board().MyBase(myBase, 10).TheirBase(theirBase, 10).WithGroundUnitForPlayer(1, TROUBLEMAKER).Build());
  const u = g.state.player1.groundArena[0];
  return { hidden: HasHidden(u.cardId, u.playId, 1), saboteur: HasSaboteur(u.cardId, u.playId, 1) };
}

// HMW_176 Village Troublemaker: "While you control an Endor base, this unit gains Hidden and Saboteur."
describe("HMW_176 Village Troublemaker", () => {
  it("gains Hidden AND Saboteur while you control an Endor base", () => {
    expect(keywords(ENDOR)).toEqual({ hidden: true, saboteur: true });
  });

  it("has neither keyword with any other base", () => {
    expect(keywords(Cards.bases.common.green30HP)).toEqual({ hidden: false, saboteur: false });
    expect(keywords(Cards.bases.hmw.duneSea)).toEqual({ hidden: false, saboteur: false });
  });

  it("an Endor base on the OPPONENT's side does not grant it", () => {
    expect(keywords(Cards.bases.common.green30HP, ENDOR)).toEqual({ hidden: false, saboteur: false });
  });

  it("Saboteur is live: it can attack the base past an enemy Sentinel", async () => {
    const g = load(board().MyBase(ENDOR, 10).WithGroundUnitForPlayer(1, TROUBLEMAKER)
      .WithGroundUnitForPlayer(2, Cards.units.sor.vigilantHonorGuards).Build());
    await g.attackWithGroundUnitAsync(1, 0);
    const res = F.prompt(g) as { baseTargetPlayers?: number[] } | null;
    expect(res?.baseTargetPlayers).toContain(2);
  });

  it("control: without an Endor base the same Sentinel blocks the base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, TROUBLEMAKER)
      .WithGroundUnitForPlayer(2, Cards.units.sor.vigilantHonorGuards).Build());
    await g.attackWithGroundUnitAsync(1, 0);
    const res = F.prompt(g) as { baseTargetPlayers?: number[] } | null;
    expect(res?.baseTargetPlayers ?? []).not.toContain(2);
  });
});
