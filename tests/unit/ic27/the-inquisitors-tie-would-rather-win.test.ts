import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const TIE = Cards.units.ic27.inquisitorsTie;

// IC27_104 The Inquisitor's TIE — Would Rather Win: cost 4, 4/5 Space, unique.
//   "On Attack: Each player with 4 or more cards in their hand discards a card from their hand."
const game = (p1Hand: number, p2Hand: number) => {
  let b = board().WithSpaceUnitForPlayer(1, TIE);
  for (let i = 0; i < p1Hand; i++) b = b.WithCardInHandForPlayer(1, MARINE);
  for (let i = 0; i < p2Hand; i++) b = b.WithCardInHandForPlayer(2, MARINE);
  return load(b.Build());
};
const attack = async (g: ReturnType<typeof game>) => { await F.attackBase(g, 0, "space"); };
const discardIfPrompted = async (g: ReturnType<typeof game>, player: 1 | 2) => {
  if (F.prompt(g)) await g.chooseCardFromHandAsync(player, 0);
};

describe("IC27_104 The Inquisitor's TIE", () => {
  it("both players at 4 cards: each discards one", async () => {
    const g = game(4, 4);
    await attack(g);
    expect(F.prompt(g)).not.toBeNull();
    await discardIfPrompted(g, 1);
    await discardIfPrompted(g, 2);
    expect(g.state.player1.hand).toHaveLength(3);
    expect(g.state.player2.hand).toHaveLength(3);
  });

  it("only the opponent has 4+: only they discard", async () => {
    const g = game(3, 5);
    await attack(g);
    await discardIfPrompted(g, 2);
    expect(g.state.player1.hand).toHaveLength(3);
    expect(g.state.player2.hand).toHaveLength(4);
  });

  it("only the attacker's controller has 4+: only they discard", async () => {
    const g = game(4, 2);
    await attack(g);
    await discardIfPrompted(g, 1);
    expect(g.state.player1.hand).toHaveLength(3);
    expect(g.state.player2.hand).toHaveLength(2);
  });

  it("3 cards each: nobody discards and no prompt appears (boundary)", async () => {
    const g = game(3, 3);
    await attack(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.hand).toHaveLength(3);
    expect(g.state.player2.hand).toHaveLength(3);
  });

  it("the attack still resolves after the discards (4 damage to the base)", async () => {
    const g = game(4, 4);
    await attack(g);
    await discardIfPrompted(g, 1);
    await discardIfPrompted(g, 2);
    expect(g.state.player2.base.damage).toBe(14);
  });
});
