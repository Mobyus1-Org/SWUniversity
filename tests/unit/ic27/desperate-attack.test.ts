import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const ATTACK = Cards.events.ic27.desperateAttack;

// IC27_134 Desperate Attack (reprint of SHD_179): "Attack with a damaged unit. It gets +2/+0 for this attack."
describe("IC27_134 Desperate Attack", () => {
  it("attacks with a damaged unit, which hits the base for +2", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ATTACK).WithGroundUnitForPlayer(1, MARINE, true, 1).Build());
    const before = g.state.player2.base.damage;
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage - before).toBe(5); // 3 power + 2 (a plain Marine attack deals 3)
  });

  it("only damaged units can be chosen", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ATTACK)
      .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF, true, 1).Build());
    await F.playFromHand(g);
    const offered = (F.prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
    expect(offered).toEqual([g.state.player1.groundArena[1].playId]);
  });

  it("the +2 lasts for that attack only", async () => {
    const g = load(board().WithCardInHandForPlayer(1, ATTACK).WithGroundUnitForPlayer(1, MARINE, true, 1).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseBaseAsync(1, 2);
    expect(F.power(g.state.player1.groundArena[0])).toBe(3);
  });
});
