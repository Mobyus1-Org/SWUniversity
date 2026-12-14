import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load } = F;
const KANAN = Cards.units.ic27.kananJarrus;

// IC27_121 Kanan Jarrus — Sometimes I Hate Being Right: a vanilla 8/7 Ground unit (no card text).
describe("IC27_121 Kanan Jarrus (Sometimes I Hate Being Right)", () => {
  it("is playable and enters the ground arena as an 8/7 with no keywords", async () => {
    const g = load(board().WithCardInHandForPlayer(1, KANAN).Build());
    await F.playFromHand(g);
    const kanan = g.state.player1.groundArena[0];
    expect(kanan.cardId).toBe(KANAN);
    expect(F.power(kanan)).toBe(8);
    expect(F.hp(kanan)).toBe(7);
    expect(F.prompt(g)).toBeNull(); // nothing to resolve
  });
});
