import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const DELEGATE = Cards.units.sec.tradeFederationDelegates; // 3/4 Ground, Official
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.twi.petitionTheSenate;

describe("TWI_100 Petition the Senate", () => {
  for (const [officials, drawn] of [[3, 3], [2, 0]] as const) {
    it(`with ${officials} Official units: draws ${drawn}`, async () => {
      let b = F.board().WithCardInHandForPlayer(1, C);
      for (let i = 0; i < officials; i++) b = b.WithGroundUnitForPlayer(1, DELEGATE);
      for (let i = 0; i < 3; i++) b = b.WithCardInDeckForPlayer(1, MARINE);
      const g = F.load(b);
      await play(g);
      expect(hand(g)).toHaveLength(drawn);
    });
  }
});
