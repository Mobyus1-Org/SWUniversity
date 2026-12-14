import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
const { board, load, MARINE, CSF } = F;
const SHIN = Cards.leaders.ash.shinHatiEagerAdversary;
const WAMPA = Cards.units.sor.wampa;       // 4/5 Ground, cost 4, Overwhelm
const EWOK = Cards.units.hmw.ewokBrigade;  // 2/4 Ground, cost 2, no text
const PORG = "LOF_254";                    // 1/1 token-like, cost 0

const offered = (g: ReturnType<typeof load>) => (F.prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
const enemy = (g: ReturnType<typeof load>, cardId: string) => g.state.player2.groundArena.find(u => u.cardId === cardId)!;

// ASH_016 Shin Hati — Eager Adversary
//   Front:    "When a friendly unit's attack ends: You may exhaust this leader. If you do, exhaust a unit that
//              costs less than the amount of combat damage dealt to a base this attack."
//   Deployed: same, no exhaust, "Use this ability only once each round."
//   Epic Action: if you control 6+ resources, deploy.
describe("ASH_016 Shin Hati — front", () => {
  it("exhausts the leader, then a unit that costs LESS than the combat damage dealt to the base", async () => {
    // Marine (3 power) hits the base for 3: costs 0–2 qualify. The enemy Marine costs 2; the CSF costs 4.
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF).Build());
    await F.attackBase(g);
    await g.chooseYesAsync(1);
    expect(offered(g)).toContain(enemy(g, MARINE).playId);
    expect(offered(g)).not.toContain(enemy(g, CSF).playId);
    await F.pick(g, [enemy(g, MARINE).playId]);
    expect(enemy(g, MARINE).ready).toBe(false);
    expect(enemy(g, CSF).ready).toBe(true); // control
    expect(g.state.player1.leader.ready).toBe(false);
  });

  it("'less than' is strict — damage equal to a unit's cost does not reach it", async () => {
    // A 2-power attacker deals 2; an enemy costing exactly 2 is NOT eligible, so nothing is offered.
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, EWOK).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackBase(g);
    expect(g.state.player2.base.damage).toBe(12);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.leader.ready).toBe(true);
  });

  it("any unit may be chosen — friendly ones and tokens included", async () => {
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, PORG).Build());
    await F.attackBase(g);
    await g.chooseYesAsync(1);
    expect(offered(g)).toHaveLength(3); // both friendly Marines and the Porg
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(g.state.player1.groundArena[1].ready).toBe(false);
  });

  it("is optional — declining keeps the leader ready and exhausts nothing", async () => {
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackBase(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseNoAsync(1);
    expect(g.state.player1.leader.ready).toBe(true);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("counts Overwhelm excess as combat damage to the base", async () => {
    // Wampa (4, Overwhelm) kills a 1-HP Porg: 3 excess goes to the base, so cost ≤ 2 units qualify.
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, WAMPA).WithGroundUnitForPlayer(2, PORG).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.base.damage).toBe(13);
    await g.chooseYesAsync(1);
    expect(offered(g)).toEqual([enemy(g, MARINE).playId]);
  });

  it("does not fire when the attack dealt no damage to a base", async () => {
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.leader.ready).toBe(true);
  });

  it("does not fire on the OPPONENT's attack", async () => {
    const g = load(board(SHIN).WithActivePlayer(2).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());
    await g.attackWithGroundUnitAsync(2, 0);
    await g.chooseBaseAsync(2, 1);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.leader.ready).toBe(true);
  });

  it("fires even when the attacker did not survive its attack", async () => {
    // A Wampa already on 4 damage kills the Porg (3 excess to the base) and dies to its 1 counter-damage.
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, WAMPA, true, 4).WithGroundUnitForPlayer(2, PORG).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackUnit(g, 0, g.state.player2.groundArena[0].playId);
    // The attacker is gone, but the base damage was dealt, so the ability still resolves.
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(F.prompt(g)?.type).toBe("Option");
  });

  it("is not offered when no unit is cheap enough — the leader is never spent for nothing", async () => {
    const g = load(board(SHIN).WithGroundUnitForPlayer(1, EWOK).Build());
    await F.attackBase(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.leader.ready).toBe(true);
  });

  it("needs a ready leader", async () => {
    const g = load(board().MyLeader(SHIN, false).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackBase(g);
    expect(F.prompt(g)).toBeNull();
  });
});

describe("ASH_016 Shin Hati — Epic Action", () => {
  it("deploys with 6 or more resources", async () => {
    const g = load(board(SHIN).Build());
    await g.deployLeaderAsync(1);
    expect(g.state.player1.leader.deployed).toBe(true);
    expect(g.state.player1.groundArena.some(u => u.cardId === SHIN)).toBe(true);
  });

  it("will not deploy with only 5 resources", async () => {
    const g = load(new GameStateBuilder()
      .MyBase(Cards.bases.common.blue30HP, 10).MyLeader(SHIN)
      .TheirBase(Cards.bases.common.green30HP, 10).TheirLeader(Cards.leaders.sor.sabineWren)
      .FillResourcesForPlayer(1, MARINE, 5).WithActivePlayer(1).Build());
    await g.deployLeaderAsync(1);
    expect(g.state.player1.leader.deployed).toBe(false);
  });
});

describe("ASH_016 Shin Hati — deployed", () => {
  async function deployed(extra: (b: ReturnType<typeof board>) => ReturnType<typeof board>) {
    const g = load(extra(board(SHIN)).Build());
    await g.deployLeaderAsync(1);
    await g.dispatchAsync(2, "pass-action", {});
    return g;
  }
  const marineIdx = (g: ReturnType<typeof load>, n = 0) =>
    g.state.player1.groundArena.map((u, i) => [u.cardId, i] as const).filter(([c]) => c === MARINE)[n][1];

  it("exhausts a cheap unit with no exhaust cost on the leader side", async () => {
    const g = await deployed(b => b.WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE));
    await F.attackBase(g, marineIdx(g));
    await g.chooseYesAsync(1);
    await F.pick(g, [enemy(g, MARINE).playId]);
    expect(enemy(g, MARINE).ready).toBe(false);
  });

  it("only once each round", async () => {
    const g = await deployed(b => b.WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE));
    await F.attackBase(g, marineIdx(g, 0));
    await g.chooseYesAsync(1);
    await F.pick(g, [enemy(g, MARINE).playId]);
    await g.dispatchAsync(2, "pass-action", {});
    await F.attackBase(g, marineIdx(g, 1));
    expect(F.prompt(g)).toBeNull(); // second hit this round: no offer
  });

  it("declining does not spend the round's use", async () => {
    const g = await deployed(b => b.WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE));
    await F.attackBase(g, marineIdx(g, 0));
    await g.chooseNoAsync(1);
    await g.dispatchAsync(2, "pass-action", {});
    await F.attackBase(g, marineIdx(g, 1));
    expect(F.prompt(g)?.type).toBe("Option");
  });
});
