import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, playFromHand, CSF } = F;

// JTL_240 Fett's Firespray — Feared Silhouette: 4/4 Space, cost 4.
// "When Played/On Attack: Deal 1 indirect damage to a player. If you control Boba Fett (as a unit,
//  upgrade, or leader), deal 2 indirect damage instead."
const SPRAY = Cards.units.jtl.fettsFirespray;

const opponent = async (g: ReturnType<typeof load>) => { await g.dispatchAsync(1, "choose-option", { option: "Opponent" }); };

describe("JTL_240 Fett's Firespray", () => {
  it("When Played: 1 indirect damage to the opponent (all on their base when they have no units)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SPRAY).Build());
    await playFromHand(g, 0);
    await opponent(g);
    expect(g.state.player2.base.damage).toBe(11);
  });

  it("When Played: the opponent assigns it — onto a unit if they like", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SPRAY).WithGroundUnitForPlayer(2, CSF).Build());
    await playFromHand(g, 0);
    await opponent(g);
    await g.dispatchAsync(2, "choose-target", { spreadDamageAssignments: [{ playId: g.state.player2.groundArena[0].playId, damage: 1 }] });
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    expect(g.state.player2.base.damage).toBe(10);
  });

  it("When Played: may be aimed at yourself", async () => {
    const g = load(board().WithCardInHandForPlayer(1, SPRAY).Build());
    await playFromHand(g, 0);
    await g.dispatchAsync(1, "choose-option", { option: "Yourself" });
    // The Firespray itself is now one of my units, so I assign the damage — to my base.
    await g.dispatchAsync(1, "choose-target", { spreadDamageAssignments: [{ playId: "player1.base", damage: 1 }] });
    expect(g.state.player1.base.damage).toBe(11);
  });

  it("On Attack: 1 indirect damage as well", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, SPRAY).Build());
    await attackBase(g, 0, "space");
    await opponent(g);
    expect(g.state.player2.base.damage).toBe(10 + 4 + 1);
  });

  it("With Boba Fett as your LEADER: 2 indirect damage instead", async () => {
    const g = load(board(Cards.leaders.sor.bobaFett).WithCardInHandForPlayer(1, SPRAY).Build());
    await playFromHand(g, 0);
    await opponent(g);
    expect(g.state.player2.base.damage).toBe(12);
  });

  it("With Boba Fett as a UNIT: 2 indirect damage instead", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.jtl.bobaFett).WithCardInHandForPlayer(1, SPRAY).Build());
    await playFromHand(g, 0);
    await opponent(g);
    expect(g.state.player2.base.damage).toBe(12);
  });

  it("control: Boba Fett on the OPPONENT's side doesn't count", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, Cards.units.jtl.bobaFett).WithCardInHandForPlayer(1, SPRAY).Build());
    await playFromHand(g, 0);
    await opponent(g);
    await g.dispatchAsync(2, "choose-target", { spreadDamageAssignments: [{ playId: "player2.base", damage: 1 }] });
    expect(g.state.player2.base.damage).toBe(11);
  });
});
