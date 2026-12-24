import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { Unit } from "@/server/engine/unit";
import { SetGame } from "@/server/engine/core-functions";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
const SHIELD = Cards.upgrades.token.shield;
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const stat = (g: G, u: Parameters<typeof Unit.FromInterface>[0]) => {
  SetGame({ currentGameState: g.state, gameLog: [] } as never);
  return { power: Unit.FromInterface(u).CurrentPower(), hp: Unit.FromInterface(u).TotalHP() };
};
const C = Cards.events.ts26.mislead;

describe("TS26_81 Mislead", () => {
  it("gives a Shield token to a unit and -3/-0 to a unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE)
      .WithGroundUnitForPlayer(2, RACER));
    await play(g);
    await F.pick(g, 1, units(g)[0].playId);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.upgradeIds(units(g)[0])).toEqual([SHIELD]);
    expect(stat(g, units(g, 2)[0]).power).toBe(1);
  });
});
