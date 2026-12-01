import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, attackBase, pick, prompt, count, SHIELD, XWING, MARINE } = F;

// LAW_076 Vult Skerris's Defender — Secret Project: 3/3 Space, cost 3.
// "When Played: If you discarded a card from your hand or deck this phase, give a Shield token to this
//  unit. On Attack: You may deal 1 damage to a space unit and exhaust it."
const VULT = Cards.units.law.vultSkerrissDefender;

describe("LAW_076 Vult Skerris's Defender (Secret Project)", () => {
  it("When Played: Shields itself if you discarded a card from your hand this phase", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VULT).Build());
    g.state.roundState.cardsDiscardedThisPhase.push({ player: 1, cardId: MARINE, playId: "d1", from: "Hand" });
    await playFromHand(g, 0);
    expect(count(g.state.player1.spaceArena[0], SHIELD)).toBe(1);
  });

  it("…or from your deck", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VULT).Build());
    g.state.roundState.cardsDiscardedThisPhase.push({ player: 1, cardId: MARINE, playId: "d1", from: "Deck" });
    await playFromHand(g, 0);
    expect(count(g.state.player1.spaceArena[0], SHIELD)).toBe(1);
  });

  it("control: no discard this phase — no Shield", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VULT).Build());
    await playFromHand(g, 0);
    expect(count(g.state.player1.spaceArena[0], SHIELD)).toBe(0);
  });

  it("control: the OPPONENT's discard doesn't count", async () => {
    const g = load(board().WithCardInHandForPlayer(1, VULT).Build());
    g.state.roundState.cardsDiscardedThisPhase.push({ player: 2, cardId: MARINE, playId: "d1", from: "Hand" });
    await playFromHand(g, 0);
    expect(count(g.state.player1.spaceArena[0], SHIELD)).toBe(0);
  });

  it("On Attack: deals 1 damage to a space unit and exhausts it", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, VULT).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player2.spaceArena[0].ready = true;
    await attackBase(g, 0, "space");
    await g.chooseYesAsync(1);
    await pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(g.state.player2.spaceArena[0].damage).toBe(1);
    expect(g.state.player2.spaceArena[0].ready).toBe(false);
  });

  it("On Attack: declining does nothing", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, VULT).WithSpaceUnitForPlayer(2, XWING).Build());
    g.state.player2.spaceArena[0].ready = true;
    await attackBase(g, 0, "space");
    await g.chooseNoAsync(1);
    expect(g.state.player2.spaceArena[0].damage).toBe(0);
    expect(g.state.player2.spaceArena[0].ready).toBe(true);
  });

  it("On Attack: only SPACE units are offered", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, VULT).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackBase(g, 0, "space");
    await g.chooseYesAsync(1);
    const ids = (prompt(g) as { fromPlayIds?: string[] }).fromPlayIds ?? [];
    expect(ids).toEqual([g.state.player1.spaceArena[0].playId]); // itself — the ground Marine is not a space unit
  });
});
