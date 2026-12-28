import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";

const OUTCAST = Cards.units.ash.outcast; // 1/4 Space
const { board, load, MARINE, power } = F;

// ASH_041 Outcast: "When a friendly unit enters play (including this one): It gets +1/+0 for this phase."
describe("ASH_041 Outcast", () => {
  it("gets +1/+0 itself when played", async () => {
    const g = load(board().WithCardInHandForPlayer(1, OUTCAST).Build());
    await g.playCardFromHandAsync(1, 0);
    expect(power(g.state.player1.spaceArena[0])).toBe(2);
  });

  it("gives +1/+0 to another friendly unit that enters play", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, OUTCAST).WithCardInHandForPlayer(1, MARINE).Build());
    await g.playCardFromHandAsync(1, 0);
    expect(power(g.state.player1.groundArena[0])).toBe(4);
    expect(power(g.state.player1.spaceArena[0])).toBe(1); // Outcast itself did not re-enter
  });

  it("does not boost an enemy unit entering play", async () => {
    const g = load(board().WithSpaceUnitForPlayer(2, OUTCAST).WithCardInHandForPlayer(1, MARINE).Build());
    await g.playCardFromHandAsync(1, 0);
    expect(power(g.state.player1.groundArena[0])).toBe(3);
  });

  it("control: without an Outcast the unit stays at printed power", async () => {
    const g = load(board().WithCardInHandForPlayer(1, MARINE).Build());
    await g.playCardFromHandAsync(1, 0);
    expect(power(g.state.player1.groundArena[0])).toBe(3);
  });
});
