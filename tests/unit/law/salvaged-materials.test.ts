import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.law.salvagedMaterials;
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(2, "pass-action", {}); await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };

describe("LAW_245 Salvaged Materials", () => {
  it("plays an Item upgrade from discard, then defeats it at regroup", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF).WithCardInDiscardForPlayer(1, Cards.upgrades.ash.bladeOfTalzin));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, g.state.player1.discard.find(c => c.cardId === Cards.upgrades.ash.bladeOfTalzin)!.playId);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
    await regroup(g);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(0);
  });
});
