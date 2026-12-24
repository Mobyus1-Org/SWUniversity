import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
import { board, load, attack } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_208 Hunter", () => {
  it("gives an exhausted defender -4/-0", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.hunter).WithGroundUnitForPlayer(2, BIG, false));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
  });
  it("leaves a ready defender alone", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.hunter).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(3);
  });
  it("has Saboteur", async () => {
    expect(HasSaboteur(Cards.units.sec.hunter)).toBe(true);
  });
});
