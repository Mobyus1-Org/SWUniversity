import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.hmw.noxiousRefinery;
const onBase = (cardId: string) => F.board().WithUpgradesOnBaseForPlayer(1, [GameStateBuilder.Upgrade(cardId, 1)]);
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("HMW_160 Noxious Refinery", () => {
  it("deals 1 damage at regroup when the top card is Aggression", async () => {
    const g = F.load(onBase(C).WithGroundUnitForPlayer(2, CSF).WithCardInDeckForPlayer(1, Cards.units.sor.explosivesArtist));
    await regroup(g);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });
});
