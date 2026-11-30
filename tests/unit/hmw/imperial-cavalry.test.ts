import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const CAV = Cards.units.hmw.imperialCavalry;
const BEAST = Cards.units.token.beast;

// HMW_250 Imperial Cavalry — Villainy, cost 6, 4/4 Ground. "When Played: Create a Beast token and
// deal 1 damage to an enemy unit." Both halves are mandatory.
const game = (enemy: boolean) => {
  let b = board(Cards.leaders.sor.darthVader).WithCardInHandForPlayer(1, CAV).WithGroundUnitForPlayer(1, MARINE);
  if (enemy) b = b.WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, F.XWING);
  return load(b.Build());
};

describe("HMW_250 Imperial Cavalry", () => {
  it("creates exactly one Beast token", async () => {
    const g = game(true);
    await F.playFromHand(g);
    expect(g.state.player1.groundArena.filter(u => u.cardId === BEAST)).toHaveLength(1);
  });

  it("then deals 1 damage to the chosen ENEMY unit — enemies only, both arenas", async () => {
    const g = game(true);
    await F.playFromHand(g);
    const p = F.prompt(g) as { fromPlayIds: string[] };
    expect([...p.fromPlayIds].sort()).toEqual([g.state.player2.groundArena[0].playId, g.state.player2.spaceArena[0].playId].sort());
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    expect(g.state.player1.groundArena.every(u => u.damage === 0)).toBe(true);
  });

  it("no enemy units: the Beast is still created and nothing is asked", async () => {
    const g = game(false);
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.groundArena.filter(u => u.cardId === BEAST)).toHaveLength(1);
  });

  it("the 1 damage can defeat a nearly-dead enemy", async () => {
    const g = load(board(Cards.leaders.sor.darthVader).WithCardInHandForPlayer(1, CAV).WithGroundUnitForPlayer(2, CSF, true, 6).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });
});
