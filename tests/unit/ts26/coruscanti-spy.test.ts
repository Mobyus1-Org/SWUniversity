import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const bases = () => F.board().MyBase(Cards.bases.common.blue30HP, 10).TheirBase(Cards.bases.common.green30HP, 10);
const C = Cards.units.ts26.coruscantiSpy;

describe("TS26_53 Coruscanti Spy", () => {
  for (const [mine, theirs, expected] of [[true, true, [8, 8]], [true, false, [8, 10]], [false, false, [10, 10]]] as const) {
    it(`heals your base: ${mine}, theirs: ${theirs}`, async () => {
      const g = F.load(bases().WithCardInHandForPlayer(1, C));
      await play(g);
      await (mine ? F.yes(g, 1) : F.decline(g));
      await (theirs ? F.yes(g, 1) : F.decline(g));
      expect([g.state.player1.base.damage, g.state.player2.base.damage]).toEqual(expected);
    });
  }
});
