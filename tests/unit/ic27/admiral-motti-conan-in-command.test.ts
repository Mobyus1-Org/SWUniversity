import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XP } = F;
const MOTTI = Cards.units.ic27.admiralMotti;
const IMPERIAL = Cards.units.hmw.outerRimGarrison; // Republic — NOT Imperial
const IMPERIAL_UNIT = Cards.units.sor.generalVeers; // Imperial

// IC27_062 Admiral Motti — Conan in Command: 2/6 Ground, Imperial Official. "Hidden / On Attack:
// Give an Experience token to each other friendly Imperial unit."
describe("IC27_062 Admiral Motti", () => {
  it("has Hidden", () => {
    const g = load(board().WithGroundUnitForPlayer(1, MOTTI).Build());
    expect(HasHidden(MOTTI, g.state.player1.groundArena[0].playId, 1)).toBe(true);
  });

  it("On Attack: each OTHER friendly Imperial unit gets an Experience token", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MOTTI).WithGroundUnitForPlayer(1, IMPERIAL_UNIT).WithGroundUnitForPlayer(1, IMPERIAL_UNIT).Build());
    await F.attackBase(g, 0);
    expect(F.count(g.state.player1.groundArena[1], XP)).toBe(1);
    expect(F.count(g.state.player1.groundArena[2], XP)).toBe(1);
    expect(F.count(g.state.player1.groundArena[0], XP)).toBe(0); // Motti himself
  });

  it("non-Imperial friendly units and enemy Imperials get nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MOTTI).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, IMPERIAL).WithGroundUnitForPlayer(2, IMPERIAL_UNIT).Build());
    await F.attackBase(g, 0);
    expect(F.count(g.state.player1.groundArena[1], XP)).toBe(0);
    expect(F.count(g.state.player1.groundArena[2], XP)).toBe(0);
    expect(F.count(g.state.player2.groundArena[0], XP)).toBe(0);
  });

  it("with no other Imperial unit nothing happens and nothing is asked", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MOTTI).Build());
    await F.attackBase(g, 0);
    expect(F.prompt(g)).toBeNull();
  });
});
