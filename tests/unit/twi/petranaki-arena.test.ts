import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { Unit } from "@/server/engine/unit";
import { SetGame } from "@/server/engine/core-functions";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const stat = (g: G, u: Parameters<typeof Unit.FromInterface>[0]) => {
  SetGame({ currentGameState: g.state, gameLog: [] } as never);
  return { power: Unit.FromInterface(u).CurrentPower(), hp: Unit.FromInterface(u).TotalHP() };
};
const C = Cards.bases.twi.petranakiArena;

describe("TWI_028 Petranaki Arena", () => {
  it("gives only your leader unit +1 power", async () => {
    const read = async (base: string) => {
      const g = F.load(F.board().MyBase(base).WithGroundUnitForPlayer(1, MARINE));
      await g.deployLeaderAsync(1);
      const [marine, leader] = [units(g).find(u => u.cardId === MARINE)!, units(g).find(u => u.cardId !== MARINE)!];
      return { marine: stat(g, marine).power, leader: stat(g, leader).power };
    };
    const plain = await read(Cards.bases.common.blue30HP);
    const boosted = await read(C);
    expect(boosted.leader).toBe(plain.leader + 1);
    expect(boosted.marine).toBe(plain.marine);
  });
});
