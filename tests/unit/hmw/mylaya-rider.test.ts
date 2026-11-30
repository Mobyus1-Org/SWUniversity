import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load } = F;
const RIDER = Cards.units.hmw.mylayaRider;
const BEAST = Cards.units.token.beast;

// HMW_262 Mylaya Rider — Heroism, cost 6, 4/4 Ground. "When Played: Create a Beast token and heal 2
// damage from your base." Automatic — no prompt.
describe("HMW_262 Mylaya Rider", () => {
  const play = async () => {
    const g = load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, RIDER).Build());
    await F.playFromHand(g);
    return g;
  };

  it("creates exactly one Beast token (no double from the When Played preview)", async () => {
    const g = await play();
    expect(g.state.player1.groundArena.filter(u => u.cardId === BEAST)).toHaveLength(1);
    expect(F.prompt(g)).toBeNull();
  });

  it("heals 2 from YOUR base only", async () => {
    const g = await play();
    expect(g.state.player1.base.damage).toBe(10 - 2);
    expect(g.state.player2.base.damage).toBe(10);
  });

  it("an undamaged base heals nothing and does not go negative", async () => {
    const g = load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, RIDER).Build());
    g.state.player1.base.damage = 1;
    await F.playFromHand(g);
    expect(g.state.player1.base.damage).toBe(0);
  });
});
