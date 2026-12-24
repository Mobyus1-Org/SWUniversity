import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("LAW_219 Anakin's Podracer", () => {
  it("strikes first while it is the only attacker", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.anakinsPodracer).WithGroundUnitForPlayer(2, MARINE, true, 0));
    g.state.player2.groundArena[0].damage = 1;
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
  });
  it("strikes simultaneously after another unit attacked", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.law.anakinsPodracer).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(2, MARINE));
    await attack(g, 1, g.state.player1.groundArena[1].playId, "base");
    await g.dispatchAsync(2, "pass-action", {});
    g.state.player2.groundArena[0].damage = 1;
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
  it("has Ambush", async () => {
    expect(HasAmbush(Cards.units.law.anakinsPodracer)).toBe(true);
  });
});
