import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const discardAt = (g: G, idx: number, player: 1 | 2 = 1) => g.dispatchAsync(player, "choose-target", { targetIndices: [idx] });
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const XWING = Cards.units.token.xWing; // 2/2 Space


const C = Cards.events.ts26.kouhunAssassination;
// TS26_33 Kouhun Assassination: "An opponent may discard a card from their hand. If they do, give a non-Vehicle unit –8/–8 for this phase."
describe("TS26_33 Kouhun Assassination", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE)
    .WithGroundUnitForPlayer(2, TOUGH).WithSpaceUnitForPlayer(2, XWING));

  it("if the opponent discards, a non-Vehicle unit gets -8/-8", async () => {
    const g = setup();
    await play(g);
    await F.yes(g, 2);
    await discardAt(g, 0, 2);
    expect(F.prompt(g)?.fromPlayIds).toEqual([units(g, 2)[0].playId]); // the X-Wing is a Vehicle
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(units(g, 2)).toHaveLength(0);
  });

  it("the opponent may refuse, and nothing happens", async () => {
    const g = setup();
    await play(g);
    await F.decline(g, 2);
    expect(units(g, 2)).toHaveLength(1);
    expect(me(g, 2).hand).toHaveLength(1);
  });

  it("does nothing against an empty hand", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
  });
});
