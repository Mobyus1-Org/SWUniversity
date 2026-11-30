import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasOverwhelm } from "@/server/engine/card-db/keyword-dictionaries.ts/overwhelm";
import * as F from "../shd/scan-fixtures";

const { board, load, MARINE } = F;
const HUX = Cards.units.ic27.generalHux;
const AIDE = Cards.units.sec.supremeCouncilAide; // 2/2 First Order, no text

// IC27_101 General Hux — Fire Ventral Cannons!: Aggression/Villainy, cost 3, 3/4 Ground, unique.
//   "Overwhelm"
//   "Each other friendly First Order unit gets +1/+0 and gains Overwhelm."
const unit = (g: ReturnType<typeof load>, cardId: string, p: 1 | 2 = 1) =>
  (p === 1 ? g.state.player1 : g.state.player2).groundArena.find(u => u.cardId === cardId)!;

describe("IC27_101 General Hux", () => {
  it("has Overwhelm himself and no power bonus from his own aura", () => {
    const g = load(board().WithGroundUnitForPlayer(1, HUX).Build());
    const hux = unit(g, HUX);
    expect(HasOverwhelm(HUX, hux.playId, 1, "x", 2)).toBe(true);
    expect(F.power(hux)).toBe(3);
  });

  it("another friendly First Order unit gets +1/+0 and Overwhelm", () => {
    const g = load(board().WithGroundUnitForPlayer(1, HUX).WithGroundUnitForPlayer(1, AIDE).Build());
    const aide = unit(g, AIDE);
    expect(F.power(aide)).toBe(3);   // 2 + 1
    expect(F.hp(aide)).toBe(2);      // HP untouched
    expect(HasOverwhelm(AIDE, aide.playId, 1, "x", 2)).toBe(true);
  });

  it("control: without Hux the same unit has neither", () => {
    const g = load(board().WithGroundUnitForPlayer(1, AIDE).Build());
    const aide = unit(g, AIDE);
    expect(F.power(aide)).toBe(2);
    expect(HasOverwhelm(AIDE, aide.playId, 1, "x", 2)).toBeFalsy();
  });

  it("a non-First Order friendly unit gets nothing", () => {
    const g = load(board().WithGroundUnitForPlayer(1, HUX).WithGroundUnitForPlayer(1, MARINE).Build());
    const marine = unit(g, MARINE);
    expect(F.power(marine)).toBe(3);
    expect(HasOverwhelm(MARINE, marine.playId, 1, "x", 2)).toBeFalsy();
  });

  it("an ENEMY First Order unit gets nothing", () => {
    const g = load(board().WithGroundUnitForPlayer(1, HUX).WithGroundUnitForPlayer(2, AIDE).Build());
    expect(F.power(unit(g, AIDE, 2))).toBe(2);
  });

  it("Overwhelm is live in combat: excess damage from the aide hits the enemy base", async () => {
    const g = load(
      board().WithGroundUnitForPlayer(1, HUX).WithGroundUnitForPlayer(1, AIDE)
        .WithGroundUnitForPlayer(2, Cards.units.hmw.ewokBrigade) // 2/4 — hmm, 4 HP
        .Build(),
    );
    const aideIdx = g.state.player1.groundArena.findIndex(u => u.cardId === AIDE);
    const target = g.state.player2.groundArena[0];
    // 3 power vs 4 HP: no excess. Damage the defender first so 3 power overkills by 2.
    g.state.player2.groundArena[0].damage = 2;
    await F.attackUnit(g, aideIdx, target.playId);
    expect(g.state.player2.base.damage).toBe(10 + 1); // 3 power − 2 remaining HP = 1 excess
  });
});
