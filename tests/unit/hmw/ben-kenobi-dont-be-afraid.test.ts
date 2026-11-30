import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const BEN = Cards.units.hmw.benKenobiDontBeAfraid;
const BRUISER = Cards.units.ash.deathTrooperSquad; // 5/4 — too strong to exhaust

// HMW_261 Ben Kenobi — Don't Be Afraid: Heroism, cost 5, 5/5 Ground.
//   "When Played: You may exhaust a unit with 3 or less power.
//    On Attack: You may heal 3 damage from another unit."
type P = { fromPlayIds: string[] };
describe("HMW_261 Ben Kenobi — When Played", () => {
  const hand = () => load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, BEN)
    .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, BRUISER).WithGroundUnitForPlayer(1, MARINE).Build());

  it("exhausts a unit with 3 or less power", async () => {
    const g = hand();
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(g.state.player2.groundArena[1].ready).toBe(true);
  });

  it("offers only units with 3 or less power — friendly too, not the 5-power ones (Ben included)", async () => {
    const g = hand();
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    const ids = (F.prompt(g) as P).fromPlayIds;
    expect(ids).toContain(g.state.player1.groundArena[0].playId);  // Marine, 3
    expect(ids).toContain(g.state.player2.groundArena[0].playId);  // CSF, 3
    expect(ids).not.toContain(g.state.player2.groundArena[1].playId); // 5 power
    expect(ids).not.toContain(g.state.player1.groundArena[1].playId); // Ben, 5 power
  });

  it("current power counts: a buffed unit drops out of range", async () => {
    const g = hand();
    g.state.player2.groundArena[0].upgrades.push({ cardId: Cards.upgrades.hmw.twilekKalikori, playId: "@", owner: 2, controller: 2 });
    await F.playFromHand(g);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).not.toContain(g.state.player2.groundArena[0].playId);
  });

  it("may be declined", async () => {
    const g = hand();
    await F.playFromHand(g);
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });

  it("nothing in range: no offer", async () => {
    const g = load(board(Cards.leaders.sor.lukeSkywalker).WithCardInHandForPlayer(1, BEN).WithGroundUnitForPlayer(2, BRUISER).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
  });
});

describe("HMW_261 Ben Kenobi — On Attack", () => {
  const inPlay = () => load(board().WithGroundUnitForPlayer(1, BEN).WithGroundUnitForPlayer(1, MARINE, true, 5)
    .WithGroundUnitForPlayer(2, CSF, true, 4).Build());

  it("heals 3 from another unit (either side)", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("never Ben himself", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseYesAsync(1);
    expect((F.prompt(g) as P).fromPlayIds).not.toContain(g.state.player1.groundArena[0].playId);
  });

  it("may be declined, and the attack still lands", async () => {
    const g = inPlay();
    await F.attackBase(g, 0);
    await g.chooseNoAsync(1);
    expect(g.state.player1.groundArena[1].damage).toBe(5);
    expect(g.state.player2.base.damage).toBeGreaterThan(10);
  });
});
