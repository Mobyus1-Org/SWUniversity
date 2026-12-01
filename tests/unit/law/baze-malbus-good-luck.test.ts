import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, playFromHand, pick, prompt, CSF, MARINE } = F;

// LAW_047 Baze Malbus — Good Luck: 6/8 Ground, cost 7. "Sentinel. When 1 or more damage is healed from this
// unit: You may deal that much damage to a unit."
const BAZE = Cards.units.law.bazeMalbusGoodLuck;
const REPAIR = Cards.events.sor.repair; // "Heal 3 damage from a unit or base."

describe("LAW_047 Baze Malbus (Good Luck)", () => {
  it("healing 3 from him lets you deal 3 damage to a unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BAZE).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(1, REPAIR).Build());
    g.state.player1.groundArena[0].damage = 5;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("the amount is what was ACTUALLY healed (2 damage on him, Repair for 3 → 2)", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BAZE).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(1, REPAIR).Build());
    g.state.player1.groundArena[0].damage = 2;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });

  it("declining deals nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BAZE).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(1, REPAIR).Build());
    g.state.player1.groundArena[0].damage = 5;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("the damage may be dealt to any unit, friendly included", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BAZE).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, REPAIR).Build());
    g.state.player1.groundArena[0].damage = 5;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toContain(g.state.player1.groundArena[1].playId);
  });

  it("control: healing ANOTHER unit does not trigger him", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BAZE).WithGroundUnitForPlayer(1, CSF).WithCardInHandForPlayer(1, REPAIR).Build());
    g.state.player1.groundArena[1].damage = 5;
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[1].playId]);
    expect(prompt(g)).toBeNull();
  });

  it("Sentinel is registered", () => {
    expect(HasSentinel(BAZE)).toBe(true);
  });
});
