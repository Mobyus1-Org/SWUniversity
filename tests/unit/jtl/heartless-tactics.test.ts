import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, GUNGAN } = F;
const EVENT = Cards.events.jtl.heartlessTactics;

// JTL_194 Heartless Tactics: cost 2 Event. "Exhaust a unit and give it –2/–0 for this phase. Then, if
// it has 0 power and isn't a leader, you may return it to its owner's hand."
const game = (enemy: string) =>
  load(board().WithCardInHandForPlayer(1, EVENT).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, enemy).Build());
const enemyUnit = (g: ReturnType<typeof load>) => g.state.player2.groundArena[0];

describe("JTL_194 Heartless Tactics", () => {
  it("exhausts the unit and gives it –2/–0 (3 power → 1): no bounce offered", async () => {
    const g = game(MARINE);
    await F.playFromHand(g);
    await F.pick(g, [enemyUnit(g).playId]);
    expect(enemyUnit(g).ready).toBe(false);
    expect(F.power(enemyUnit(g))).toBe(1);
    expect(F.hp(enemyUnit(g))).toBe(3);
    expect(F.prompt(g)).toBeNull();
  });

  it("a 2-power unit drops to 0: you MAY return it — Yes puts it in its owner's hand", async () => {
    const g = game(GUNGAN);
    await F.playFromHand(g);
    await F.pick(g, [enemyUnit(g).playId]);
    expect(F.prompt(g)).not.toBeNull();
    await g.chooseYesAsync(1);
    await F.pick(g, [enemyUnit(g).playId]);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player2.hand.some(c => c.cardId === GUNGAN)).toBe(true);
  });

  it("declining the return leaves it exhausted and at 0 power", async () => {
    const g = game(GUNGAN);
    await F.playFromHand(g);
    await F.pick(g, [enemyUnit(g).playId]);
    await g.chooseNoAsync(1);
    expect(enemyUnit(g).ready).toBe(false);
    expect(F.power(enemyUnit(g))).toBe(0);
  });

  it("it can target your own unit; its OWNER gets it back", async () => {
    const g = load(board().WithCardInHandForPlayer(1, EVENT).WithGroundUnitForPlayer(1, GUNGAN).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.hand.some(c => c.cardId === GUNGAN)).toBe(true);
  });

  it("a LEADER unit at 0 power is never offered the return", async () => {
    const g = load(board(Cards.leaders.sor.sabineWren).WithCardInHandForPlayer(1, EVENT).Build()); // deployed: 2/5
    await g.deployLeaderAsync(1);
    await g.dispatchAsync(2, "pass-action", {});
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(F.power(g.state.player1.groundArena[0])).toBe(0);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(F.prompt(g)).toBeNull();
  });
});
