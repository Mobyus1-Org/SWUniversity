import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { Unit } from "@/server/engine/unit";
import { NameBlanked } from "@/server/engine/named-cards";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { GameTestAdapter } from "../game-test-adapter";
import * as F from "../priority-fixtures";

// TS26_36 Tribunal (Unit 6/8 Space, cost 10, Vigilance/Cunning)
// "This unit costs 2 resources less to play for each other card you played this phase.
//  When Played: Give each other unit -2/-2 for this phase."

const TRIBUNAL = Cards.units.ts26.tribunal;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3
const CSF = Cards.units.sor.consularSecurityForce; // 3/7
const TIE = Cards.units.sor.tieLnFighter; // 2/1
const TROOPER = Cards.units.sor.deathStarStormtrooper; // 3/1
const HK87 = Cards.units.lof.hk87AssassinDroid; // 4/4 — When Defeated: 2 damage to each ground unit

/** Cunning base + Vigilance leader: Tribunal has no aspect penalty, so it costs exactly 10. */
function board(resources = 20) {
  const b = new GameStateBuilder()
    .MyBase(Cards.bases.common.yellow30HP)
    .MyLeader(Cards.leaders.sor.directorKrennic)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, resources)
    .FillResourcesForPlayer(2, MARINE, 14)
    .WithActivePlayer(1);
  for (let i = 0; i < 4; i++) b.WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE);
  return b;
}

const ready = (g: GameTestAdapter) => g.state.player1.resources.filter(r => r.ready).length;
const play = (g: GameTestAdapter, player: 1 | 2, cardId: string) =>
  g.playCardFromHandAsync(player, (player === 1 ? g.state.player1 : g.state.player2).hand.findIndex(c => c.cardId === cardId));
const pass = (g: GameTestAdapter, player: 1 | 2) => g.dispatchAsync(player, "pass-action", {});

/** Plays Tribunal and returns how many resources it cost. */
async function costOfTribunal(g: GameTestAdapter): Promise<number> {
  const before = ready(g);
  await play(g, 1, TRIBUNAL);
  expect(g.state.player1.spaceArena.some(u => u.cardId === TRIBUNAL)).toBe(true);
  return before - ready(g);
}

const stats = (g: GameTestAdapter, player: 1 | 2, arena: "groundArena" | "spaceArena") =>
  (player === 1 ? g.state.player1 : g.state.player2)[arena]
    .map(u => [u.cardId, Unit.FromInterface(u).CurrentPower(), Unit.FromInterface(u).TotalHP()]);

describe("TS26_36 Tribunal — cost", () => {
  it("costs 10 as the first card of the phase, so 9 resources are not enough", async () => {
    expect(await costOfTribunal(F.load(board().WithCardInHandForPlayer(1, TRIBUNAL)))).toBe(10);

    const short = F.load(board(9).WithCardInHandForPlayer(1, TRIBUNAL));
    await play(short, 1, TRIBUNAL);
    expect(short.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(short.state.player1.spaceArena).toHaveLength(0);
  });

  it("costs 2 less for each other card you played this phase, units and upgrades alike", async () => {
    const g = F.load(board()
      .WithCardInHandForPlayer(1, TIE)
      .WithCardInHandForPlayer(1, Cards.units.jtl.traceMartez)
      .WithCardInHandForPlayer(1, TRIBUNAL));
    await play(g, 1, TIE);
    await pass(g, 2);
    await play(g, 1, Cards.units.jtl.traceMartez);
    await g.chooseOptionAsync(1, "Play as Pilot");
    await g.chooseSpaceUnitAsync(1, 0);
    expect(g.state.player1.spaceArena[0].upgrades.map(u => u.cardId)).toEqual([Cards.units.jtl.traceMartez]);
    await pass(g, 2);
    expect(await costOfTribunal(g)).toBe(6);
  });

  it("does not count the opponent's cards", async () => {
    const g = F.load(board().WithActivePlayer(2).WithCardInHandForPlayer(2, MARINE).WithCardInHandForPlayer(1, TRIBUNAL));
    await play(g, 2, MARINE);
    expect(await costOfTribunal(g)).toBe(10);
  });

  it("does not count cards played in an earlier phase", async () => {
    const g = F.load(board().WithCardInHandForPlayer(1, TIE).WithCardInHandForPlayer(1, TRIBUNAL));
    await play(g, 1, TIE);
    await pass(g, 2);
    await pass(g, 1);
    await g.dispatchAsync(1, "pass-resource", {});
    await g.dispatchAsync(2, "pass-resource", {});
    expect(g.state.gamePhase).toBe("ActionPhase");
    if (g.state.activePlayer === 2) await pass(g, 2);
    expect(await costOfTribunal(g)).toBe(10);
  });
});

describe("TS26_36 Tribunal — When Played", () => {
  it("gives every other unit -2/-2, friendly and enemy, in both arenas, but not itself", async () => {
    const g = F.load(board()
      .WithGroundUnitForPlayer(1, CSF)
      .WithSpaceUnitForPlayer(1, Cards.units.ash.atStRaider)
      .WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(1, TRIBUNAL));
    const raider = Unit.FromInterface(g.state.player1.spaceArena[0]);
    const [power, hp] = [raider.CurrentPower(), raider.TotalHP()];

    await play(g, 1, TRIBUNAL);

    expect(stats(g, 1, "groundArena")).toEqual([[CSF, 1, 5]]);
    expect(stats(g, 2, "groundArena")).toEqual([[CSF, 1, 5]]);
    expect(stats(g, 1, "spaceArena")).toEqual([[Cards.units.ash.atStRaider, power - 2, hp - 2], [TRIBUNAL, 6, 8]]);
  });

  it("defeats every unit left with no HP, on both sides, including a damaged one", async () => {
    const g = F.load(board()
      .WithGroundUnitForPlayer(1, TROOPER)
      .WithGroundUnitForPlayer(1, CSF, true, 5)
      .WithGroundUnitForPlayer(2, TROOPER)
      .WithGroundUnitForPlayer(2, TROOPER)
      .WithGroundUnitForPlayer(2, CSF)
      .WithSpaceUnitForPlayer(2, TIE)
      .WithCardInHandForPlayer(1, TRIBUNAL));

    await play(g, 1, TRIBUNAL);

    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(F.ids(g.state.player2.groundArena)).toEqual([CSF]);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(F.prompt(g)).toBeUndefined();
  });

  it("fires the When Defeated of a unit it kills", async () => {
    const g = F.load(board()
      .WithGroundUnitForPlayer(2, HK87, true, 2)
      .WithGroundUnitForPlayer(1, CSF)
      .WithCardInHandForPlayer(1, TRIBUNAL));

    await play(g, 1, TRIBUNAL);

    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.groundArena[0].damage).toBe(2);
  });

  it("wears off when the action phase ends", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(1, TRIBUNAL));
    await play(g, 1, TRIBUNAL);
    await pass(g, 2);
    await pass(g, 1);
    expect(stats(g, 2, "groundArena")).toEqual([[CSF, 3, 7]]);
  });

  it("does nothing, discount included, once an opposing Galen Erso names it", async () => {
    const g = F.load(board()
      .FillResourcesForPlayer(2, MARINE, 6)
      .WithGroundUnitForPlayer(1, CSF)
      .WithCardInHandForPlayer(1, Cards.units.sec.galenErso)
      .WithCardInHandForPlayer(2, MARINE)
      .WithCardInHandForPlayer(2, TRIBUNAL));
    await play(g, 1, Cards.units.sec.galenErso);
    await F.pick(g, 1, "Tribunal");
    await play(g, 2, MARINE);
    await pass(g, 1);
    expect(NameBlanked(g.state, TRIBUNAL, 2)).toBe(true);

    const before = g.state.player2.resources.filter(r => r.ready).length;
    await play(g, 2, TRIBUNAL);

    // 10 plus 2+2 for Player 2's two missing aspects, with no discount for the Marine.
    expect(before - g.state.player2.resources.filter(r => r.ready).length).toBe(14);
    expect(g.state.player2.spaceArena.map(u => u.cardId)).toEqual([TRIBUNAL]);
    expect(stats(g, 1, "groundArena")[0]).toEqual([CSF, 3, 7]);
  });
});
