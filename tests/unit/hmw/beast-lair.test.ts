import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.upgrades.hmw.beastLair;
const onBase = (cardId: string) => F.board().WithUpgradesOnBaseForPlayer(1, [GameStateBuilder.Upgrade(cardId, 1)]);
const regroup = async (g: ReturnType<typeof F.load>) => { await g.dispatchAsync(1, "pass-action", {}); await g.dispatchAsync(2, "pass-action", {}); };
import { GameStateBuilder } from "@/server/engine/game-state-builder";

describe("HMW_147 Beast Lair", () => {
  it("may discard a card for a Beast when the action phase starts", async () => {
    const g = F.load(onBase(C).WithCardInHandForPlayer(1, MARINE));
    await regroup(g);
    await g.passResourceAsync(1);
    await g.passResourceAsync(2);
    await g.chooseOptionAsync(1, "0");
    expect(g.state.player1.groundArena).toHaveLength(1);
  });

  it("can be skipped", async () => {
    const g = F.load(onBase(C).WithCardInHandForPlayer(1, MARINE));
    await regroup(g);
    await g.passResourceAsync(1);
    await g.passResourceAsync(2);
    await g.chooseOptionAsync(1, "skip");
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player1.hand.length).toBeGreaterThan(0);
  });
});
