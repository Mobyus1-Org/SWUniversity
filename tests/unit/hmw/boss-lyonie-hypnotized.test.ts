import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF, XP, SHIELD } = F;
const LYONIE = Cards.units.hmw.bossLyonie;
const WEAKNESS = Cards.units.token.weakness;
const NON_TOKEN = Cards.upgrades.hmw.enraged;

// HMW_057 Boss Lyonie — Hypnotized: Cunning/Vigilance, cost 5, 5/5 Ground, unique.
//   "When Played/On Attack: You may choose a token upgrade attached to another unit. Give another
//    one of those tokens to that unit."
const hand = (b: ReturnType<typeof board>) => load(b.WithCardInHandForPlayer(1, LYONIE).Build());
type P = { type: string; fromPlayIds: string[] };

describe("HMW_057 Boss Lyonie — When Played", () => {
  it("copies a Shield token: that unit ends with two Shields", async () => {
    const g = hand(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(SHIELD, 1)]));
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].upgrades[0].playId]);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(2);
  });

  it("copies an Experience token the same way", async () => {
    const g = hand(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(XP, 1)]));
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].upgrades[0].playId]);
    expect(F.count(g.state.player1.groundArena[0], XP)).toBe(2);
  });

  it("with a Shield AND an Experience on one unit, the player picks which one to copy", async () => {
    const g = hand(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(SHIELD, 1), F.up(XP, 1)]));
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).toHaveLength(2);
    const xpUpgrade = g.state.player1.groundArena[0].upgrades.find(u => u.cardId === XP)!;
    await F.pick(g, [xpUpgrade.playId]);
    expect(F.count(g.state.player1.groundArena[0], XP)).toBe(2);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });

  it("two identical tokens on one unit are ONE choice", async () => {
    const g = hand(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(XP, 1), F.up(XP, 1)]));
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).toHaveLength(1);
  });

  it("an enemy unit's token is a legal choice (\"another unit\"), and that enemy unit gets the copy", async () => {
    const g = hand(board().WithGroundUnitForPlayer(2, CSF).WithUpgradesOnGroundUnitForPlayer(2, 0, [F.up(SHIELD, 2)]));
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].upgrades[0].playId]);
    expect(F.count(g.state.player2.groundArena[0], SHIELD)).toBe(2);
  });

  it("a Weakness token is a token upgrade too", async () => {
    const g = hand(board().WithGroundUnitForPlayer(2, CSF).WithUpgradesOnGroundUnitForPlayer(2, 0, [F.up(WEAKNESS, 1)]));
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].upgrades[0].playId]);
    expect(F.count(g.state.player2.groundArena[0], WEAKNESS)).toBe(2);
  });

  it("a non-token upgrade is not offered, so with only that there is no offer", async () => {
    const g = hand(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(NON_TOKEN, 1)]));
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("no tokens anywhere: no offer", async () => {
    const g = hand(board().WithGroundUnitForPlayer(1, MARINE));
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });

  it("may be declined", async () => {
    const g = hand(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(SHIELD, 1)]));
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(1);
  });
});

describe("HMW_057 Boss Lyonie — On Attack", () => {
  const inPlay = () => load(board()
    .WithGroundUnitForPlayer(1, LYONIE).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(SHIELD, 1)])
    .WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 1, [F.up(XP, 1)])
    .Build());

  it("his OWN token is not a choice — only the other unit's", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    const p = F.prompt(g) as P;
    expect(p.fromPlayIds).toEqual([g.state.player1.groundArena[1].upgrades[0].playId]);
  });

  it("copies the token onto that unit when attacking", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[1].upgrades[0].playId]);
    expect(F.count(g.state.player1.groundArena[1], XP)).toBe(2);
    expect(F.count(g.state.player1.groundArena[0], SHIELD)).toBe(1); // Lyonie unchanged
  });

  it("may be declined, and the attack still lands", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(F.count(g.state.player1.groundArena[1], XP)).toBe(1);
    expect(g.state.player2.base.damage).toBeGreaterThan(10);
  });
});
