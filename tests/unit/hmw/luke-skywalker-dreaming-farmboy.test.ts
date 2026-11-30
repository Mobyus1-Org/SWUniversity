import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { RaidAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/raid";
import * as F from "../shd/scan-fixtures";
const { board, load } = F;
const LUKE = Cards.units.hmw.lukeDreamingFarmboy;

// HMW_208 Luke Skywalker — Dreaming Farmboy: Cunning/Heroism, cost 1, 1/3 Ground, unique.
//   "Raid 1 / While it's the first round of the game, this unit enters play ready."
const play = async (round: number) => {
  const g = load(board(Cards.leaders.sor.darthVader).WithCurrentRoundBeing(round).WithCardInHandForPlayer(1, LUKE).Build());
  await F.playFromHand(g);
  return g;
};

describe("HMW_208 Luke Skywalker — Dreaming Farmboy", () => {
  it("enters play READY in the first round", async () => {
    const g = await play(1);
    expect(g.state.player1.groundArena[0].cardId).toBe(LUKE);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });

  it("enters play exhausted in round 2 (control)", async () => {
    const g = await play(2);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });

  it("Raid 1", async () => {
    const g = await play(1);
    const luke = g.state.player1.groundArena[0];
    expect(RaidAmount(LUKE, luke.playId, 1)).toBe(1);
  });

  it("round 1: he can attack right away — 1 power + Raid 1", async () => {
    const g = await play(1);
    // The opponent must act (or pass) between P1's turns.
    await g.dispatchAsync(2, "pass-action", {});
    await F.attackBase(g, 0);
    expect(g.state.player2.base.damage - 10).toBe(2);
  });
});
