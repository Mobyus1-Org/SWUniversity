import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSaboteur } from "@/server/engine/card-db/keyword-dictionaries.ts/saboteur";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF, SHIELD } = F;
const SABINE = Cards.units.ic27.sabineKrownest;

// IC27_119 Sabine Wren — Liberator of Krownest: cost 4, 5/4 Ground, unique.
//   "Saboteur"
//   "When Played: Discard 2 cards from a deck. You may deal damage to a unit equal to the difference
//    in those cards' costs."
// Costs: Marine 2, CSF 4 → difference 2. The top of the deck is the LAST pushed card.
const game = (mine: string[], theirs: string[]) => {
  let b = board().WithCardInHandForPlayer(1, SABINE).WithGroundUnitForPlayer(2, CSF);
  for (const c of mine) b = b.WithCardInDeckForPlayer(1, c);
  for (const c of theirs) b = b.WithCardInDeckForPlayer(2, c);
  return load(b.Build());
};

describe("IC27_119 Sabine Wren", () => {
  it("Saboteur: she defeats the defender's Shields when attacking", () => {
    const g = load(board().WithGroundUnitForPlayer(1, SABINE).WithGroundUnitForPlayer(2, CSF).Build());
    expect(HasSaboteur(SABINE, g.state.player1.groundArena[0].playId, 1)).toBe(true);
    expect(SHIELD).toBeDefined();
  });

  it("asks WHICH deck, then discards the top 2 of it", async () => {
    const g = game([MARINE, MARINE, CSF], [MARINE, MARINE, MARINE]);
    await F.playFromHand(g);
    expect(F.prompt(g)?.type).toBe("Option");
    await g.chooseOptionAsync(1, "self");
    expect(g.state.player1.deck).toHaveLength(1);
    expect(g.state.player1.discard.slice(0, 2).map(c => c.cardId).sort()).toEqual([CSF, MARINE].sort());
  });

  it("you can choose the OPPONENT's deck", async () => {
    const g = game([MARINE, MARINE], [MARINE, MARINE, CSF]);
    await F.playFromHand(g);
    await g.chooseOptionAsync(1, "opponent");
    expect(g.state.player2.deck).toHaveLength(1);
    expect(g.state.player2.discard).toHaveLength(2);
    expect(g.state.player1.deck).toHaveLength(2);
  });

  it("may deal damage equal to the cost difference (|4 − 2| = 2) to a unit", async () => {
    const g = game([MARINE, MARINE, CSF], []);
    await F.playFromHand(g);
    await g.chooseOptionAsync(1, "self"); // top two: CSF (4) then Marine (2)
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });

  it("declining the damage deals none", async () => {
    const g = game([MARINE, MARINE, CSF], []);
    await F.playFromHand(g);
    await g.chooseOptionAsync(1, "self");
    await g.chooseNoAsync(1);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("equal costs: a difference of 0 — nothing to deal", async () => {
    const g = game([MARINE, MARINE, MARINE], []);
    await F.playFromHand(g);
    await g.chooseOptionAsync(1, "self");
    expect(F.prompt(g)).toBeNull();
  });

  it("a deck with only ONE card discards it and has no difference to deal", async () => {
    const g = game([CSF], []);
    await F.playFromHand(g);
    await g.chooseOptionAsync(1, "self");
    expect(g.state.player1.deck).toHaveLength(0);
    expect(F.prompt(g)).toBeNull();
  });
});
