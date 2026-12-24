import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ic27.betrayedTrust;

describe("IC27_055 Betrayed Trust", () => {
  it("the chosen enemy unit deals no combat damage this phase", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    await F.pick(g, 1, units(g, 2)[0].playId);
    await g.dispatchAsync(2, "initiate-attack", { playId: units(g, 2)[0].playId });
    await g.chooseBaseAsync(2, 1);
    expect(g.state.player1.base.damage).toBe(0);
  });
});
