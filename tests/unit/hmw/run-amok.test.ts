import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE } = F;
const RUN_AMOK = Cards.events.hmw.runAmok;
const BEAST = Cards.units.token.beast;

const offered = (g: ReturnType<typeof load>) => (F.prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];

// HMW_194 Run Amok: "Create a Beast token. Deal 1 damage to a friendly ground unit and 1 damage to an
// enemy ground unit."
describe("HMW_194 Run Amok", () => {
  it("creates a Beast, then deals 1 to a friendly and 1 to an enemy ground unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, RUN_AMOK).Build());
    await F.playFromHand(g);
    expect(g.state.player1.groundArena.filter(u => u.cardId === BEAST)).toHaveLength(1);
    const friendlyMarine = g.state.player1.groundArena.find(u => u.cardId === MARINE)!;
    await F.pick(g, [friendlyMarine.playId]);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena.find(u => u.cardId === MARINE)!.damage).toBe(1);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    // control: the Beast was not the one hit
    expect(g.state.player1.groundArena.find(u => u.cardId === BEAST)!.damage).toBe(0);
  });

  it("the new Beast is itself a legal friendly target", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, RUN_AMOK).Build());
    await F.playFromHand(g);
    // The Beast is the only friendly ground unit, so it is the only choice offered.
    const beast = g.state.player1.groundArena.find(u => u.cardId === BEAST)!;
    expect(offered(g)).toEqual([beast.playId]);
    await F.pick(g, [beast.playId]);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena.find(u => u.cardId === BEAST)!.damage).toBe(1);
  });

  it("with no enemy ground unit the friendly half still resolves", async () => {
    const g = load(board().WithCardInHandForPlayer(1, RUN_AMOK).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena.find(u => u.cardId === BEAST)!.playId]);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.groundArena.find(u => u.cardId === BEAST)!.damage).toBe(1);
  });

  it("space units are not legal targets on either side — only ground", async () => {
    const g = load(board()
      .WithSpaceUnitForPlayer(1, F.XWING).WithSpaceUnitForPlayer(2, F.XWING)
      .WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, RUN_AMOK).Build());
    await F.playFromHand(g);
    expect(offered(g)).toEqual([g.state.player1.groundArena.find(u => u.cardId === BEAST)!.playId]);
    await F.pick(g, offered(g));
    expect(offered(g)).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("both hits land together — a friendly unit it kills does not stop the enemy half", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE, true, 2).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, RUN_AMOK).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena.find(u => u.cardId === MARINE)!.playId]);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena.some(u => u.cardId === MARINE)).toBe(false);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });
});
