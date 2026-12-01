import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, pick, prompt, power, hp, MARINE, CSF } = F;

// LAW_041 Nothing Left to Fear — Event, cost 5. "Choose a friendly unit and give it +2/+2 for this phase.
// Then, you may defeat a non-leader unit with power equal to or less than the chosen unit."
const NLTF = Cards.events.law.nothingLeftToFear;
const CATAMARAN = Cards.units.hmw.coastalCatamarans; // 8/8
const offered = (g: ReturnType<typeof load>) => (prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];

describe("LAW_041 Nothing Left to Fear", () => {
  it("gives the chosen friendly unit +2/+2, then may defeat a unit with power ≤ its NEW power", async () => {
    const g = load(board().WithCardInHandForPlayer(1, NLTF).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(power(g.state.player1.groundArena[0])).toBe(5);
    expect(hp(g.state.player1.groundArena[0])).toBe(9);
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("the +2 counts for the comparison: a 5-power enemy qualifies (3+2), a 6-power one does not", async () => {
    const g = load(board().WithCardInHandForPlayer(1, NLTF).WithGroundUnitForPlayer(1, CSF)
      .WithGroundUnitForPlayer(2, Cards.units.law.bobaFettForAPrice) // 6/5
      .WithGroundUnitForPlayer(2, Cards.units.law.bobaFettForAPrice).Build());
    g.state.player2.groundArena[1].upgrades.push(F.up(Cards.upgrades.sor.academyTraining, 2)); // 8/7 — out of range
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    expect(offered(g)).not.toContain(g.state.player2.groundArena[0].playId); // 6 power > 5
    expect(offered(g)).toEqual([g.state.player1.groundArena[0].playId]);     // only the buffed unit itself
  });

  it("units with MORE power than the chosen unit are not offered", async () => {
    const g = load(board().WithCardInHandForPlayer(1, NLTF).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CATAMARAN).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    expect(offered(g)).not.toContain(g.state.player2.groundArena.find(u => u.cardId === CATAMARAN)!.playId);
    expect(offered(g)).toContain(g.state.player2.groundArena.find(u => u.cardId === MARINE)!.playId);
  });

  it("leader units are not legal targets for the defeat", async () => {
    const g = load(board().WithCardInHandForPlayer(1, NLTF).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    g.state.player2.leader.deployed = true;
    g.state.player2.groundArena.push({ cardId: Cards.leaders.sor.sabineWren, playId: "L2", owner: 2, controller: 2, ready: true, damage: 0, upgrades: [], captives: [] } as never);
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    expect(offered(g)).not.toContain("L2");
  });

  it("the defeat is optional: declining leaves every unit alive", async () => {
    const g = load(board().WithCardInHandForPlayer(1, NLTF).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena).toHaveLength(1);
  });

  it("the buff is only for THIS phase (a phase effect, not permanent)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, NLTF).WithGroundUnitForPlayer(1, CSF).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.currentEffects.some(e => e.duration === "Phase" && e.targetPlayId === g.state.player1.groundArena[0].playId)).toBe(true);
  });
});
