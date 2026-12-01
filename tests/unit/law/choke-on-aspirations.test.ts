import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, SHIELD, MARINE, CSF, XWING } = F;

// LAW_102 Choke on Aspirations — Event, cost 1. "Deal up to 5 damage to a friendly non-Vehicle unit. If it
// survives, heal damage from your base equal to the damage dealt this way."
const CHOKE = Cards.events.law.chokeOnAspirations;

async function run(g: ReturnType<typeof load>, amount: number, idx = 0) {
  await playFromHand(g, 0);
  await pick(g, [g.state.player1.groundArena[idx].playId]);
  await g.chooseOptionAsync(1, String(amount));
}

describe("LAW_102 Choke on Aspirations", () => {
  it("deals the chosen damage and, if the unit survives, heals your base by that much", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CHOKE).WithGroundUnitForPlayer(1, CSF).Build());
    await run(g, 4);
    expect(g.state.player1.groundArena[0].damage).toBe(4);
    expect(g.state.player1.base.damage).toBe(6); // 10 − 4
  });

  it("if the unit does NOT survive, the base is not healed", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CHOKE).WithGroundUnitForPlayer(1, MARINE).Build());
    await run(g, 5);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player1.base.damage).toBe(10);
  });

  it("'up to 5': zero damage is allowed and heals nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CHOKE).WithGroundUnitForPlayer(1, CSF).Build());
    await run(g, 0);
    expect(g.state.player1.groundArena[0].damage).toBe(0);
    expect(g.state.player1.base.damage).toBe(10);
  });

  it("a Shield absorbs the damage, so nothing was 'dealt this way' and nothing heals", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CHOKE).WithGroundUnitForPlayer(1, CSF).Build());
    g.state.player1.groundArena[0].upgrades.push(F.up(SHIELD, 1));
    await run(g, 3);
    expect(g.state.player1.base.damage).toBe(10);
  });

  it("only FRIENDLY NON-VEHICLE units are offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CHOKE).WithGroundUnitForPlayer(1, CSF).WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player1.groundArena[0].playId]);
  });

  it("with no legal unit nothing happens", async () => {
    const g = load(board().WithCardInHandForPlayer(1, CHOKE).WithSpaceUnitForPlayer(1, XWING).Build());
    await playFromHand(g, 0);
    expect(prompt(g)).toBeNull();
  });
});
