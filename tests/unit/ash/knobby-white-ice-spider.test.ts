import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const ADV = Cards.upgrades.token.advantage;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.units.ash.knobbyWhiteIceSpider;

describe("ASH_178 Knobby White Ice Spider", () => {
  for (const enemies of [2, 0]) {
    it(`gets ${enemies} Advantage tokens with ${enemies} enemy units`, async () => {
      let b = F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE);
      for (let i = 0; i < enemies; i++) b = b.WithGroundUnitForPlayer(2, CSF);
      const g = F.load(b);
      await play(g);
      expect(F.upgradeIds(units(g)[1])).toEqual(Array(enemies).fill(ADV));
      expect(HasHidden(C)).toBe(true);
    });
  }
});
