import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const XWING = Cards.units.token.xWing; // 2/2 Space token
const hand = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).hand;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.sec.reconnaissance;

describe("SEC_125 Reconnaissance", () => {
  for (const [name, ground, space, drawn] of [["both", true, true, 2], ["only ground", true, false, 0], ["only space", false, true, 0]] as const) {
    it(`with ${name}: draws ${drawn}`, async () => {
      let b = F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF);
      if (ground) b = b.WithGroundUnitForPlayer(1, MARINE);
      if (space) b = b.WithSpaceUnitForPlayer(1, XWING);
      const g = F.load(b);
      await play(g);
      expect(hand(g)).toHaveLength(drawn);
    });
  }
});
