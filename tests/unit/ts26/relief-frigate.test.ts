import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ts26.reliefFrigate;

describe("TS26_42 Relief Frigate", () => {
  const setup = () => F.load(F.board().MyBase(Cards.bases.common.blue30HP, 10)
    .TheirBase(Cards.bases.common.green30HP, 10).WithCardInHandForPlayer(1, C));

  it("choosing the enemy base heals yours", async () => {
    const g = setup();
    await play(g);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player1.base.damage).toBe(7);
    expect(g.state.player2.base.damage).toBe(10);
  });

  it("choosing your base heals theirs", async () => {
    const g = setup();
    await play(g);
    await F.pick(g, 1, "player1.base");
    expect(g.state.player1.base.damage).toBe(10);
    expect(g.state.player2.base.damage).toBe(7);
  });
});
