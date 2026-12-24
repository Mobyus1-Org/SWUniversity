import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ts26.rupingRider;

describe("TS26_67 Ruping Rider", () => {
  it("with 15 damage on your base, deals 2 damage to a base", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.common.blue30HP, 15).WithCardInHandForPlayer(1, C));
    await play(g);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(2);
  });

  it("with less damage nothing happens", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.common.blue30HP, 14).WithCardInHandForPlayer(1, C));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
    expect(g.state.player2.base.damage).toBe(0);
  });
});
