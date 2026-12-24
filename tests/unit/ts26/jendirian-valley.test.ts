import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids, searchIdsFor } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TS26_18 Jendirian Valley", () => {
  it("searches 8 and resources a card", async () => {
    const g = load(board().WithCardInHandForPlayer(1, 'TS26_18').WithCardInDeckForPlayer(1, BIG).WithCardInDeckForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    const before = g.state.player1.resources.length;
    await g.chooseDeckSearchAsync(1, searchIdsFor(g, BIG));
    expect(g.state.player1.resources).toHaveLength(before + 1);
    expect(ids(g.state.player1.deck)).toEqual([MARINE]);
  });
});
