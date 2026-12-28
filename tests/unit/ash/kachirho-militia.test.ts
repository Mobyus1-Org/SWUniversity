import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.ash.kachirhoMilitia;

describe("ASH_160 Kachirho Militia", () => {
  it("readies when an enemy ground unit attacks your base, once each round", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(1, C, false));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });

  it("ignores space attackers", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithSpaceUnitForPlayer(2, Cards.units.ash.onyxCinder).WithGroundUnitForPlayer(1, C, false));
    await F.attack(g, 2, g.state.player2.spaceArena[0].playId, "base");
    expect(g.state.player1.groundArena[0].ready).toBe(false);
  });
});
