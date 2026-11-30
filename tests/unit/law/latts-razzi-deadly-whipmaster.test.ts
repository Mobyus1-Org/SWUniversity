import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, count, SHIELD, XP, CSF, MARINE } = F;

// LAW_039 Latts Razzi — Deadly Whipmaster: 2/1 Ground, cost 3.
// "When Played: Give a Shield token or an Experience token to this unit. Then, she deals damage
//  equal to her power to an enemy ground unit."
const LATTS = Cards.units.law.lattsRazziDeadlyWhipmaster;
const latts = (g: ReturnType<typeof load>) => g.state.player1.groundArena.find(u => u.cardId === LATTS)!;

describe("LAW_039 Latts Razzi (Deadly Whipmaster)", () => {
  it("Shield: she deals her printed 2 power to an enemy ground unit", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LATTS).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "shield");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(count(latts(g), SHIELD)).toBe(1);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });

  it("Experience: the token raises her power first, so she deals 3", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LATTS).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "experience");
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(count(latts(g), XP)).toBe(1);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("only ENEMY units are offered — her own side is not a target", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LATTS).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "shield");
    const needed = prompt(g) as { fromPlayIds?: string[] } | null;
    expect(needed?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("control: the token is still given when there is no enemy ground unit, and nothing else happens", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LATTS).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "shield");
    expect(count(latts(g), SHIELD)).toBe(1);
    expect(prompt(g)).toBeNull();
  });

  it("an enemy SPACE unit is not a legal target", async () => {
    const g = load(board().WithCardInHandForPlayer(1, LATTS).WithSpaceUnitForPlayer(2, F.XWING).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "shield");
    expect(prompt(g)).toBeNull();
    expect(g.state.player2.spaceArena[0].damage).toBe(0);
  });
});
