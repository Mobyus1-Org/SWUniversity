import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ash.buyTime;

describe("ASH_091 Buy Time", () => {
  it("creates a Mandalorian token that has Sentinel this phase", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await play(g);
    const token = units(g)[0];
    expect(token.cardId).toBe(Cards.units.token.mandalorian);
    await g.dispatchAsync(2, "initiate-attack", { playId: units(g, 2)[0].playId });
    // The offer is what enforces Sentinel: only the token may be attacked, not the base.
    expect(F.prompt(g)?.fromPlayIds).toEqual([token.playId]);
  });
});
