import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ts26.twilight;

describe("TS26_41 Twilight", () => {
  for (const [cards, damage] of [[5, 7], [4, 10]] as const) {
    it(`with ${cards} cards in the discard pile: base ends at ${damage} damage`, async () => {
      let b = F.board().MyBase(Cards.bases.common.blue30HP, 10).WithCardInHandForPlayer(1, C);
      for (let i = 0; i < cards; i++) b = b.WithCardInDiscardForPlayer(1, MARINE);
      const g = F.load(b);
      await play(g);
      expect(g.state.player1.base.damage).toBe(damage);
    });
  }
});
