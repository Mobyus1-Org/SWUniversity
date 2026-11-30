import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase } = F;

// JTL_243 Quasar TIE Carrier — 5/7 Space, cost 6. "On Attack: Create a TIE Fighter token."
const CARRIER = Cards.units.jtl.quasarTieCarrier;
const TIE = Cards.units.token.tieFighter;
const ties = (g: ReturnType<typeof load>) => g.state.player1.spaceArena.filter(u => u.cardId === TIE);

describe("JTL_243 Quasar TIE Carrier", () => {
  it("On Attack creates a TIE Fighter token", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, CARRIER).Build());
    expect(ties(g)).toHaveLength(0);
    await attackBase(g, 0, "space");
    expect(ties(g)).toHaveLength(1);
  });

  it("creates one more each time it attacks", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, CARRIER).Build());
    await attackBase(g, 0, "space");
    await g.dispatchAsync(2, "pass-action", {});
    // The Carrier exhausted attacking; ready it for a second attack within the same fixture.
    g.state.player1.spaceArena.find(u => u.cardId === CARRIER)!.ready = true;
    await attackBase(g, g.state.player1.spaceArena.findIndex(u => u.cardId === CARRIER), "space");
    expect(ties(g)).toHaveLength(2);
  });

  it("control: a plain space unit's attack creates no token", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, F.XWING).Build());
    await attackBase(g, 0, "space");
    expect(ties(g)).toHaveLength(0);
  });
});
