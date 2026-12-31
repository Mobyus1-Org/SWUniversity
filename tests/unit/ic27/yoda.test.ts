import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { GameTestAdapter } from "../game-test-adapter";
import * as F from "../priority-fixtures";

// IC27_035 Yoda (Unit 3/4 Ground, cost 3)
// "On Attack: You may choose an enemy unit. Prevent all combat damage that would be dealt to and
//  dealt by that unit for this phase."

const YODA = Cards.units.ic27.yoda;
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3
const CSF = Cards.units.sor.consularSecurityForce; // 3/7
const WAMPA = Cards.units.sor.wampa; // 4/5 — Overwhelm
const TROOPER = Cards.units.sor.deathStarStormtrooper; // 3/1
const TIE = Cards.units.sor.tieLnFighter; // 2/1 Space
const SHIELD = Cards.upgrades.token.shield;

function board() {
  const b = F.board().WithGroundUnitForPlayer(1, YODA);
  for (let i = 0; i < 4; i++) b.WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(2, MARINE);
  return b;
}

const ground = (g: GameTestAdapter, player: 1 | 2) => (player === 1 ? g.state.player1 : g.state.player2).groundArena;
const space = (g: GameTestAdapter, player: 1 | 2) => (player === 1 ? g.state.player1 : g.state.player2).spaceArena;
const pass = (g: GameTestAdapter, player: 1 | 2) => g.dispatchAsync(player, "pass-action", {});
const offered = (g: GameTestAdapter) => (F.prompt(g) as { fromPlayIds?: string[] } | undefined)?.fromPlayIds ?? [];

/** Yoda attacks `target` and Player 1 chooses `chosenPlayId` for the prevention. */
async function yodaChooses(g: GameTestAdapter, chosenPlayId: string, target: string = "base") {
  await F.attack(g, 1, ground(g, 1)[0].playId, target);
  await F.yes(g, 1);
  await F.pick(g, 1, chosenPlayId);
  expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
}

/** `player` attacks `target` with `attackerPlayId`, the other player having had their turn. */
async function attackAs(g: GameTestAdapter, player: 1 | 2, attackerPlayId: string, target: string) {
  if (g.state.activePlayer !== player) await pass(g, g.state.activePlayer as 1 | 2);
  await F.attack(g, player, attackerPlayId, target);
  expect(g.lastDispatchResponse?.invalidAction).toBeFalsy();
}

describe("IC27_035 Yoda", () => {
  it("offers only enemy units, in both arenas", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, TIE));
    await F.attack(g, 1, ground(g, 1)[0].playId, "base");
    await F.yes(g, 1);
    expect(offered(g).sort()).toEqual([ground(g, 2)[0].playId, space(g, 2)[0].playId].sort());
  });

  it("stops combat damage both ways when the chosen unit is the one he attacks", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(2, MARINE));
    await yodaChooses(g, ground(g, 2)[0].playId, ground(g, 2)[0].playId);
    expect(ground(g, 1)[0].damage).toBe(0);
    expect(ground(g, 2).map(u => [u.cardId, u.damage])).toEqual([[MARINE, 0]]);
  });

  it("changes nothing when declined", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(2, MARINE));
    await F.attack(g, 1, ground(g, 1)[0].playId, ground(g, 2)[0].playId);
    await F.decline(g);
    expect(ground(g, 2)).toHaveLength(0);
    expect(ground(g, 1)[0].damage).toBe(3);
  });

  it("covers the chosen unit for the rest of the phase, attacked or attacking", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE));
    const marine = () => ground(g, 2)[0];
    await yodaChooses(g, marine().playId);

    await attackAs(g, 1, ground(g, 1)[1].playId, marine().playId);
    expect([marine().damage, ground(g, 1)[1].damage]).toEqual([0, 0]);

    await attackAs(g, 2, marine().playId, ground(g, 1)[2].playId);
    expect([marine().damage, ground(g, 1)[2].damage]).toEqual([0, 0]);
  });

  it("stops the chosen unit's combat damage to a base", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(2, MARINE));
    await yodaChooses(g, ground(g, 2)[0].playId);
    expect(g.state.player2.base.damage).toBe(3);
    await attackAs(g, 2, ground(g, 2)[0].playId, "base");
    expect(g.state.player1.base.damage).toBe(0);
  });

  it("leaves other enemy units fighting normally", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF));
    await yodaChooses(g, ground(g, 2)[0].playId);
    await attackAs(g, 1, ground(g, 1)[1].playId, ground(g, 2)[1].playId);
    expect([ground(g, 1)[1].damage, ground(g, 2)[1].damage]).toEqual([3, 3]);
  });

  it("does not stop ability damage", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, Cards.events.sor.openFire));
    await yodaChooses(g, ground(g, 2)[0].playId);
    await pass(g, 2);
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, ground(g, 2)[0].playId);
    expect(ground(g, 2)).toHaveLength(0);
  });

  it("ends with the phase", async () => {
    const g = F.load(board().WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CSF));
    await yodaChooses(g, ground(g, 2)[0].playId);
    await pass(g, 2);
    await pass(g, 1);
    await g.dispatchAsync(1, "pass-resource", {});
    await g.dispatchAsync(2, "pass-resource", {});
    await attackAs(g, 1, ground(g, 1)[1].playId, ground(g, 2)[0].playId);
    expect([ground(g, 1)[1].damage, ground(g, 2)[0].damage]).toEqual([3, 3]);
  });

  it("leaves no excess for Overwhelm, and doesn't use up the chosen unit's Shield", async () => {
    const g = F.load(board()
      .WithGroundUnitForPlayer(1, WAMPA)
      .WithGroundUnitForPlayer(2, TROOPER)
      .WithUpgradesOnGroundUnitForPlayer(2, 0, [GameStateBuilder.Upgrade(SHIELD, 2)]));
    await yodaChooses(g, ground(g, 2)[0].playId);
    await attackAs(g, 1, ground(g, 1)[1].playId, ground(g, 2)[0].playId);
    expect(ground(g, 2).map(u => [u.damage, u.upgrades.map(x => x.cardId)])).toEqual([[0, [SHIELD]]]);
    expect(g.state.player2.base.damage).toBe(3); // only Yoda's own hit
    expect(ground(g, 1)[1].damage).toBe(0);
  });

  it("is not beaten by an attack's own bonus damage", async () => {
    const MARROK = Cards.units.ash.marroksFiendFighter; // +2/+0 while attacking a damaged unit
    const g = F.load(board()
      .WithSpaceUnitForPlayer(1, MARROK)
      .WithSpaceUnitForPlayer(2, Cards.units.sor.systemPatrolCraft, true, 1));
    await yodaChooses(g, space(g, 2)[0].playId);
    await attackAs(g, 1, space(g, 1)[0].playId, space(g, 2)[0].playId);
    expect(space(g, 2)[0].damage).toBe(1);
  });

  it("is not beaten by the bonus damage of a chosen attacker either", async () => {
    const MARROK = Cards.units.ash.marroksFiendFighter;
    const g = F.load(board()
      .WithSpaceUnitForPlayer(1, Cards.units.sor.systemPatrolCraft, true, 1)
      .WithSpaceUnitForPlayer(2, MARROK));
    await yodaChooses(g, space(g, 2)[0].playId);
    await attackAs(g, 2, space(g, 2)[0].playId, space(g, 1)[0].playId);
    expect([space(g, 1)[0].damage, space(g, 2)[0].damage]).toEqual([1, 0]);
  });

  it("lets unpreventable damage through, and still stops the other side's", async () => {
    const g = F.load(board()
      .WithGroundUnitForPlayer(1, Cards.units.law.industriousTeam) // Underworld 4/7
      .WithSpaceUnitForPlayer(1, Cards.units.ash.gorianShardsCorsair) // friendly Underworld damage is unpreventable
      .WithGroundUnitForPlayer(2, MARINE));
    await yodaChooses(g, ground(g, 2)[0].playId);
    await attackAs(g, 1, ground(g, 1)[1].playId, ground(g, 2)[0].playId);
    expect(ground(g, 2)).toHaveLength(0);
    expect(ground(g, 1)[1].damage).toBe(0);
  });

  it("asks no one to pay to prevent damage that is already prevented", async () => {
    const MANDO = Cards.units.ash.theMandalorianDevotedRescuer;
    const g = F.load(board()
      .WithGroundUnitForPlayer(1, CSF)
      .WithGroundUnitForPlayer(2, CSF)
      .WithGroundUnitForPlayer(2, MANDO)
      .WithUpgradesOnGroundUnitForPlayer(2, 1, [GameStateBuilder.Upgrade(SHIELD, 2)]));
    await yodaChooses(g, ground(g, 2)[0].playId);
    await attackAs(g, 1, ground(g, 1)[1].playId, ground(g, 2)[0].playId);
    expect(F.prompt(g)).toBeUndefined();
    expect(ground(g, 2)[1].upgrades).toHaveLength(1);
  });

  it("also covers damage Maul would pass to another unit", async () => {
    const g = F.load(board()
      .WithGroundUnitForPlayer(1, Cards.units.shd.maul)
      .WithGroundUnitForPlayer(1, Cards.units.shd.lomPyke)
      .WithGroundUnitForPlayer(2, CSF));
    await yodaChooses(g, ground(g, 2)[0].playId);
    await attackAs(g, 1, ground(g, 1)[1].playId, ground(g, 2)[0].playId);
    await F.yes(g, 1);
    await F.pick(g, 1, ground(g, 1)[2].playId);
    expect([ground(g, 1)[1].damage, ground(g, 1)[2].damage, ground(g, 2)[0].damage]).toEqual([0, 0, 0]);
  });
});
