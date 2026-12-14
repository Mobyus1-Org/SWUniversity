import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, XP, count } = F;
const SHUTTLE = Cards.units.jtl.shuttleTydirium;
const ODD = Cards.units.ic27.jTypeNubianStarship; // cost 3
const EVEN = MARINE;                              // cost 2

// JTL_200 Shuttle Tydirium (Fly Casual, 2/4 Space): "On Attack: Discard a card from your deck. If it has
// an odd cost, you may give an Experience token to another unit."
const setup = (deckCard: string) => load(board().WithSpaceUnitForPlayer(1, SHUTTLE).WithGroundUnitForPlayer(1, MARINE)
  .WithCardInDeckForPlayer(1, deckCard).Build());

describe("JTL_200 Shuttle Tydirium (Fly Casual)", () => {
  it("discards the top card; an odd cost offers an Experience token for ANOTHER unit", async () => {
    const g = setup(ODD);
    await F.attackBase(g, 0, "space");
    expect(g.state.player1.discard.some(c => c.cardId === ODD)).toBe(true);
    await g.chooseYesAsync(1);
    const offered = (F.prompt(g) as { fromPlayIds?: string[] } | null)?.fromPlayIds ?? [];
    expect(offered).toEqual([g.state.player1.groundArena[0].playId]); // not the Shuttle itself
    await F.pick(g, offered);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(1);
  });

  it("declining gives no token", async () => {
    const g = setup(ODD);
    await F.attackBase(g, 0, "space");
    await g.chooseNoAsync(1);
    expect(count(g.state.player1.groundArena[0], XP)).toBe(0);
  });

  it("an even cost still discards but offers nothing", async () => {
    const g = setup(EVEN);
    await F.attackBase(g, 0, "space");
    expect(g.state.player1.discard.some(c => c.cardId === EVEN)).toBe(true);
    expect(F.prompt(g)).toBeNull();
    expect(count(g.state.player1.groundArena[0], XP)).toBe(0);
  });
});
