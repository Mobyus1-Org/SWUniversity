import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.upgrades.hmw.carboniteChamber;
const onBase = (cardId: string) => F.board().WithUpgradesOnBaseForPlayer(1, [GameStateBuilder.Upgrade(cardId, 1)]);
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { CanUnitReady } from "@/server/engine/core-functions";

describe("HMW_095 Carbonite Chamber", () => {
  it("defeats itself so a non-Vehicle unit doesn't ready at the next regroup", async () => {
    const g = F.load(onBase(C).WithGroundUnitForPlayer(2, CSF, false));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.base.upgrades![0].playId });
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.base.upgrades).toHaveLength(0);
    expect(CanUnitReady(g.state, g.state.player2.groundArena[0])).toBe(false);
  });
});
