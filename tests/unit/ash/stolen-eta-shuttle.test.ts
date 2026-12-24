import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { Unit } from "@/server/engine/unit";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import { SetGame } from "@/server/engine/core-functions";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const ships = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const stat = (g: G, u: Parameters<typeof Unit.FromInterface>[0]) => {
  SetGame({ currentGameState: g.state, gameLog: [] } as never);
  return { power: Unit.FromInterface(u).CurrentPower(), hp: Unit.FromInterface(u).TotalHP() };
};
const C = Cards.units.ash.stolenEtaShuttle;

describe("ASH_125 Stolen Eta Shuttle", () => {
  for (const [initiative, power] of [[1, 5], [2, 3]] as const) {
    it(`initiative with player ${initiative}: power ${power}`, () => {
      const g = F.load(F.board().WithInitiativePlayerBeing(initiative).WithSpaceUnitForPlayer(1, C));
      expect(stat(g, ships(g)[0]).power).toBe(power);
      expect(HasHidden(C)).toBe(true);
    });
  }
});
