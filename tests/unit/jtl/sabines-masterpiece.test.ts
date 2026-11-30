import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, pick, prompt, count, XP, MARINE, CSF } = F;

// JTL_250 Sabine's Masterpiece — Crazy Colorful: 3/3 Space, cost 3 (Heroism only).
// "On Attack: If you control a: Vigilance unit, heal 2 damage from a base. Command unit, give an
//  Experience token to a unit. Aggression unit, deal 1 damage to a unit or a base. Cunning unit,
//  exhaust or ready a resource."
const SABINE = Cards.units.jtl.sabinesMasterpiece;
const DSS = Cards.units.sor.deathStarStormtrooper; // Aggression
const RACER = Cards.units.sor.swoopRacer;          // Cunning

const withSabine = () => board().WithSpaceUnitForPlayer(1, SABINE);

describe("JTL_250 Sabine's Masterpiece", () => {
  it("Vigilance unit: heals 2 damage from the chosen base", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, CSF).Build());
    await attackBase(g, 0, "space"); // attacks the P2 base (10 → 13)
    await g.chooseBaseAsync(1, 1);
    expect(g.state.player1.base.damage).toBe(8);
  });

  it("Vigilance heal may go to the OPPONENT's base too ('a base')", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, CSF).Build());
    await attackBase(g, 0, "space");
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(10 + 3 - 2);
  });

  it("Command unit: gives an Experience token to the chosen unit", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, MARINE).Build());
    await attackBase(g, 0, "space");
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(1);
  });

  it("Aggression unit: deals 1 damage to a unit", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, DSS).WithGroundUnitForPlayer(2, CSF).Build());
    await attackBase(g, 0, "space");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("Aggression unit: …or 1 damage to a base", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, DSS).Build());
    await attackBase(g, 0, "space");
    await g.chooseBaseAsync(1, 1);
    expect(g.state.player1.base.damage).toBe(11);
  });

  it("Cunning unit: may exhaust one of your resources", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, RACER).Build());
    const readyBefore = g.state.player1.resources.filter(r => r.ready).length;
    await attackBase(g, 0, "space");
    await g.chooseOptionAsync(1, "exhaust:1");
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(readyBefore - 1);
  });

  it("Cunning unit: …or ready one that is exhausted", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, RACER).Build());
    g.state.player1.resources[0].ready = false;
    const readyBefore = g.state.player1.resources.filter(r => r.ready).length;
    await attackBase(g, 0, "space");
    await g.chooseOptionAsync(1, "ready:1");
    expect(g.state.player1.resources.filter(r => r.ready).length).toBe(readyBefore + 1);
  });

  it("with several aspects, each bullet resolves, in printed order", async () => {
    const g = load(withSabine().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, MARINE).Build());
    await attackBase(g, 0, "space");
    // Vigilance first (heal a base), then Command (Experience token).
    expect(prompt(g)?.type).toBe("Target");
    await g.chooseBaseAsync(1, 1);
    const marine = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    await pick(g, [marine.playId]);
    expect(g.state.player1.base.damage).toBe(8);
    expect(count(g.state.player1.groundArena.find(u => u.cardId === MARINE)!, XP)).toBe(1);
  });

  it("control: none of the four aspects means no prompt and no effect", async () => {
    const g = load(withSabine().Build());
    await attackBase(g, 0, "space");
    expect(prompt(g)).toBeNull();
    expect(g.state.player1.base.damage).toBe(10);
  });
});
