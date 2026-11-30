import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import * as F from "../shd/scan-fixtures";
const { board, load, XP, MARINE } = F;
const MAZ = Cards.units.ic27.mazKanataCallsToYou;
const OVERGROWTH = Cards.events.hmw.overgrowth; // "Resource this card." — a resourcing route

// IC27_089 Maz Kanata — It Calls to You: Command, cost 2, 2/1 Ground, unique.
//   "Hidden"
//   "When you resource a card (including during the regroup phase): Give an Experience token to this unit."
const xp = (g: ReturnType<typeof load>) => F.count(g.state.player1.groundArena.find(u => u.cardId === MAZ)!, XP);

describe("IC27_089 Maz Kanata", () => {
  it("Hidden: she can't be attacked the phase she was played", () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAZ).Build());
    const maz = g.state.player1.groundArena[0];
    expect(HasHidden(MAZ, maz.playId, 1)).toBe(true);
  });

  it("resourcing a card by an ability gives her an Experience token", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAZ).WithCardInHandForPlayer(1, OVERGROWTH).Build());
    await F.playFromHand(g);
    expect(xp(g)).toBe(1);
  });

  it("control: a played event that goes to the DISCARD (no resourcing) gives nothing", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAZ).WithCardInHandForPlayer(1, Cards.events.sor.strikeTrue)
      .WithGroundUnitForPlayer(2, MARINE).Build());
    await F.playFromHand(g);
    if (F.prompt(g)) await F.pick(g, [g.state.player1.groundArena[0].playId]);
    if (F.prompt(g)) await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(xp(g)).toBe(0);
  });

  it("the regroup-phase resource counts", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAZ).WithCardInHandForPlayer(1, MARINE).Build());
    g.state.gamePhase = "RegroupResource";
    g.state.activePlayer = 1;
    await g.regroupResourceAsync(1, 0);
    expect(xp(g)).toBe(1);
  });

  it("the OPPONENT resourcing does not trigger her", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MAZ).WithCardInHandForPlayer(2, OVERGROWTH).WithActivePlayer(2).Build());
    await g.dispatchAsync(2, "play-card", { cardId: OVERGROWTH, fromZone: "Hand" });
    expect(xp(g)).toBe(0);
  });
});
