import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const GROGU = Cards.leaders.ash.groguCharmingCompanion;
const QUEEN = Cards.units.hmw.queenAmidalaRetakingTheed;  // unique, cost 4
const MACE = Cards.units.hmw.maceWindu;                   // unique, cost 3
const EWOK = Cards.units.hmw.ewokBrigade;                 // 2/4, vanilla

const groguUnit = (g: ReturnType<typeof load>) => g.state.player1.groundArena.find(u => u.cardId === GROGU);

// ASH_018 Grogu — Charming Companion
//   Front:    "When you play a unique unit that costs 4 or more: If this leader is ready, you may deploy him."
//   Deployed: "While another friendly unit is defending, it gets +1/+0.
//              While another friendly unit is attacking, the defending unit gets –1/–0."
describe("ASH_018 Grogu — triggered deploy", () => {
  it("offers to deploy when you play a unique unit that costs 4 or more, and Yes deploys him free", async () => {
    const g = load(board(GROGU).WithCardInHandForPlayer(1, QUEEN).Build());
    const before = g.state.player1.resources.filter(r => r.ready).length;
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect(g.state.player1.leader.deployed).toBe(true);
    expect(groguUnit(g)).toBeDefined();
    // Only the Queen was paid for — deploying Grogu costs nothing.
    expect(before - g.state.player1.resources.filter(r => r.ready).length).toBeLessThanOrEqual(6);
    expect(g.state.player1.groundArena.some(u => u.cardId === QUEEN)).toBe(true);
  });

  it("declining leaves him ready in the leader zone", async () => {
    const g = load(board(GROGU).WithCardInHandForPlayer(1, QUEEN).Build());
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(g.state.player1.leader.deployed).toBe(false);
    expect(g.state.player1.leader.ready).toBe(true);
  });

  it("deploying this way does not use up the Epic Action", async () => {
    const g = load(board(GROGU).WithCardInHandForPlayer(1, QUEEN).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect(g.state.player1.leader.epicActionUsed).toBe(false);
  });

  it("a unique unit costing only 3 does not trigger him", async () => {
    const g = load(board(GROGU).WithCardInHandForPlayer(1, MACE).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("a NON-unique unit costing 4 does not trigger him", async () => {
    const g = load(board(GROGU).WithCardInHandForPlayer(1, CSF).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("an exhausted Grogu is not offered", async () => {
    const g = load(board().MyLeader(GROGU, false).WithCardInHandForPlayer(1, QUEEN).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("the OPPONENT's unique unit does not trigger him", async () => {
    const g = load(board(GROGU).WithActivePlayer(2).FillResourcesForPlayer(2, MARINE, 14).WithCardInHandForPlayer(2, QUEEN).Build());
    await g.playCardFromHandAsync(2, 0);
    const r = g.lastDispatchResponse?.resolutionNeeded as { player?: number } | undefined;
    expect(r?.player === 1).toBe(false);
    expect(g.state.player1.leader.deployed).toBe(false);
  });

  it("has no Epic Action — the manual deploy is refused", async () => {
    const g = load(board(GROGU).Build());
    await g.deployLeaderAsync(1);
    expect(g.state.player1.leader.deployed).toBe(false);
  });
});

describe("ASH_018 Grogu — deployed", () => {
  async function deployedBoard(extra: (b: ReturnType<typeof board>) => ReturnType<typeof board>) {
    const g = load(extra(board(GROGU).WithCardInHandForPlayer(1, QUEEN)).Build());
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    return g;
  }

  it("another friendly unit that is DEFENDING gets +1/+0", async () => {
    const g = await deployedBoard(b => b.WithGroundUnitForPlayer(1, EWOK).WithGroundUnitForPlayer(2, CSF));
    // P2 is up: its 3/7 CSF attacks the friendly 2/4 Ewok, which hits back for 2 + 1.
    await g.attackWithGroundUnitAsync(2, 0);
    await F.pick(g, [g.state.player1.groundArena.find(u => u.cardId === EWOK)!.playId], 2);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("control: without Grogu the same defender deals only its printed power", async () => {
    const g = load(board(GROGU).WithActivePlayer(2).WithGroundUnitForPlayer(1, EWOK).WithGroundUnitForPlayer(2, CSF).Build());
    await g.attackWithGroundUnitAsync(2, 0);
    await F.pick(g, [g.state.player1.groundArena[0].playId], 2);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });

  it("Grogu himself gets no +1/+0 when defending ('another')", async () => {
    const g = await deployedBoard(b => b.WithGroundUnitForPlayer(2, CSF));
    await g.attackWithGroundUnitAsync(2, 0);
    await F.pick(g, [groguUnit(g)!.playId], 2);
    expect(g.state.player2.groundArena[0].damage).toBe(0); // Grogu has no power
  });

  it("the DEFENDING enemy unit gets –1/–0 while another friendly unit attacks", async () => {
    const g = await deployedBoard(b => b.WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, EWOK));
    await g.dispatchAsync(2, "pass-action", {});
    await F.attackUnit(g, g.state.player1.groundArena.findIndex(u => u.cardId === MARINE), g.state.player2.groundArena[0].playId);
    // The 2-power Ewok defends at 2 − 1 = 1.
    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.damage).toBe(1);
  });

  it("no –1/–0 when GROGU himself attacks ('another friendly unit')", async () => {
    const g = await deployedBoard(b => b.WithGroundUnitForPlayer(2, EWOK));
    await g.dispatchAsync(2, "pass-action", {});
    await F.attackUnit(g, g.state.player1.groundArena.findIndex(u => u.cardId === GROGU), g.state.player2.groundArena[0].playId);
    expect(groguUnit(g)!.damage).toBe(2); // the Ewok's full 2
  });

  it("the –1/–0 lasts only for that attack", async () => {
    const g = await deployedBoard(b => b.WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await g.dispatchAsync(2, "pass-action", {});
    await F.attackUnit(g, g.state.player1.groundArena.findIndex(u => u.cardId === MARINE), g.state.player2.groundArena[0].playId);
    expect(F.power(g.state.player2.groundArena[0])).toBe(3);
  });
});
