import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import * as P from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
const { board, load, playFromHand, pick, attackBase, prompt, MARINE, CSF } = F;

// LAW_149 Rey — Skywalker: 9/9 Ground, cost 8. "Opponents can't take control of this unit. This unit can't
// be defeated by enemy card abilities."
const REY = Cards.units.law.reySkywalker;
const MAUL = Cards.units.law.maulMasterOfTheShadowCollective;
const VANQUISH = Cards.events.sor.vanquish;

describe("LAW_149 Rey (Skywalker)", () => {
  it("an enemy Vanquish can't defeat her", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithCardInHandForPlayer(2, VANQUISH).FillResourcesForPlayer(2, MARINE, 14).WithActivePlayer(2).Build());
    await g.playCardFromHandAsync(2, 0);
    const offered = (prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
    if (offered.includes(g.state.player1.groundArena[0].playId)) await pick(g, [g.state.player1.groundArena[0].playId], 2);
    expect(g.state.player1.groundArena.some(u => u.cardId === REY)).toBe(true);
  });

  it("control: her OWN controller's Vanquish does defeat her ('enemy card abilities')", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithCardInHandForPlayer(1, VANQUISH).Build());
    await playFromHand(g, 0);
    await pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("control: combat is not a card ability — she can still die in combat", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithGroundUnitForPlayer(2, CSF).Build());
    g.state.player1.groundArena[0].damage = 8;
    await g.dispatchAsync(1, "pass-action", {});
    await g.attackWithGroundUnitAsync(2, 0);
    await g.dispatchAsync(2, "choose-target", { targetPlayIds: [g.state.player1.groundArena[0].playId] });
    expect(g.state.player1.groundArena).toHaveLength(0);
  });

  it("an opponent's Maul can't take control of her", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).WithGroundUnitForPlayer(2, MAUL).WithActivePlayer(2).Build());
    await g.attackWithGroundUnitAsync(2, 0);
    await g.chooseBaseAsync(2, 1);
    await g.chooseYesAsync(2);
    await pick(g, [g.state.player1.groundArena[0].playId], 2);
    expect(g.state.player1.groundArena.some(u => u.cardId === REY && u.controller === 1)).toBe(true);
    expect(g.state.player2.groundArena.some(u => u.cardId === REY)).toBe(false);
  });

  it("she attacks as a normal 9-power unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, REY).Build());
    await attackBase(g, 0);
    expect(g.state.player2.base.damage).toBe(19);
  });
});

// The puzzle line: she can be neither taken nor defeated by an opponent's cards until The Tree Remembers
// strips her abilities. Each case has exactly the resources the two events cost.
describe("LAW_149 Rey (Skywalker) removed after The Tree Remembers", () => {
  const TREE = Cards.events.law.theTreeRemembers;       // cost 4
  const NO_GLORY = Cards.events.jtl.noGloryOnlyResults; // cost 5
  const FORGOTTEN = Cards.events.law.lostAndForgotten;  // cost 6

  /** P1 (Krennic covers Vigilance and Villainy, so no penalties) holds the two events; P2 has Rey. */
  const setup = (resources: number, second: string, myBaseDamage = 0) => P.load(new GameStateBuilder()
    .MyBase(Cards.bases.common.blue30HP, myBaseDamage)
    .MyLeader(Cards.leaders.sor.directorKrennic)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, MARINE, resources)
    .WithCardInHandForPlayer(1, TREE)
    .WithCardInHandForPlayer(1, second)
    .WithGroundUnitForPlayer(2, REY)
    .WithActivePlayer(1));

  type G = ReturnType<typeof setup>;
  const spent = (g: G) => g.state.player1.resources.filter(r => !r.ready).length;
  const playOnRey = async (g: G) => {
    await g.playCardFromHandAsync(1, 0);
    await P.pick(g, 1, g.state.player2.groundArena[0].playId);
  };
  const stripThen = async (g: G) => {
    await playOnRey(g);
    expect(spent(g)).toBe(4);
    expect(g.state.player2.groundArena[0].cardId).toBe(REY); // she costs 8, so Tree doesn't defeat her
    await g.dispatchAsync(2, "pass-action", {});
  };

  it("9 resources: The Tree Remembers, then No Glory, Only Results takes and defeats her", async () => {
    const g = setup(9, NO_GLORY);
    await stripThen(g);
    await playOnRey(g);
    expect(spent(g)).toBe(9);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(P.ids(g.state.player2.discard)).toEqual([REY]); // back to her owner
  });

  it("10 resources: The Tree Remembers, then Lost and Forgotten defeats her and heals 3", async () => {
    const g = setup(10, FORGOTTEN, 5);
    await stripThen(g);
    await playOnRey(g);
    expect(spent(g)).toBe(10);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(P.ids(g.state.player2.discard)).toEqual([REY]);
    expect(g.state.player1.base.damage).toBe(2);
  });

  it("without The Tree Remembers, neither event can remove her", async () => {
    for (const event of [NO_GLORY, FORGOTTEN]) {
      const g = setup(9, event);
      await g.playCardFromHandAsync(1, 1);
      const offered = (P.prompt(g)?.fromPlayIds ?? []).includes(g.state.player2.groundArena[0]?.playId);
      if (offered) await P.pick(g, 1, g.state.player2.groundArena[0].playId);
      expect(g.state.player2.groundArena.map(u => u.cardId), event).toEqual([REY]);
    }
  });

  // Cards where the choice isn't an ordinary target: each still counts as an enemy card against her.
  it("an enemy Lethal Crackdown leaves her in play, but its base damage still lands", async () => {
    const CRACKDOWN = Cards.events.twi.lethalCrackdown;
    const g = P.load(P.board().WithCardInHandForPlayer(1, CRACKDOWN).WithGroundUnitForPlayer(2, REY));
    await g.playCardFromHandAsync(1, 0);
    await P.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(P.ids(g.state.player2.groundArena)).toEqual([REY]);
    expect(g.state.player1.base.damage).toBe(9);
  });

  for (const [name, card] of [["Merciless Contest", Cards.events.twi.mercilessContest], ["The Tragedy of Plagueis", Cards.events.lof.theTragedyOfPlagueis]] as const) {
    it(`an opponent made to choose her for ${name} keeps her`, async () => {
      const g = P.load(P.board().WithCardInHandForPlayer(1, card).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, REY));
      await g.playCardFromHandAsync(1, 0);
      await P.pick(g, 1, g.state.player1.groundArena[0].playId);
      await P.pick(g, 2, g.state.player2.groundArena[0].playId);
      expect(P.ids(g.state.player2.groundArena)).toEqual([REY]);
    });
  }

  it("Governor's Shuttle can't make her controller lose her", async () => {
    const SHUTTLE = Cards.units.law.governorsShuttle;
    const g = P.load(P.board().WithCardInHandForPlayer(1, SHUTTLE).WithGroundUnitForPlayer(2, REY));
    await g.playCardFromHandAsync(1, 0);
    await P.pick(g, 1, g.state.player1.spaceArena[0].playId);
    await P.pick(g, 2, g.state.player2.groundArena[0].playId);
    expect(P.ids(g.state.player2.groundArena)).toEqual([REY]);
  });
});
