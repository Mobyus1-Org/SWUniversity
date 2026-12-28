import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const up = (cardId: string, owner: 1 | 2 = 1) => ({ cardId, playId: "@", owner, controller: owner });


const C = Cards.upgrades.ash.thereIsNoConflict;
const OTHER = Cards.upgrades.ash.sabinesLightsaber;
const XP = Cards.upgrades.token.experience;

// ASH_199 There Is No Conflict: "When Played: Return any number of other upgrades on attached unit to their owners' hands."
describe("ASH_199 There Is No Conflict", () => {
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TOUGH)
    .WithUpgradesOnGroundUnitForPlayer(1, 0, [up(OTHER), up(XP)]));
  const play = async (g: G) => { await g.playCardFromHandAsync(1, 0); await F.pick(g, 1, units(g)[0].playId); };

  it("returns a chosen upgrade to its owner's hand and leaves the rest", async () => {
    const g = setup();
    await play(g);
    const other = units(g)[0].upgrades.find(u => u.cardId === OTHER)!;
    await F.pick(g, 1, other.playId);
    expect(me(g).hand.map(c => c.cardId)).toEqual([OTHER]);
    expect(F.upgradeIds(units(g)[0]).sort()).toEqual([C, XP].sort());
  });

  it("can return nothing", async () => {
    const g = setup();
    await play(g);
    await F.chooseNothing(g);
    expect(me(g).hand).toHaveLength(0);
    expect(F.upgradeIds(units(g)[0])).toContain(OTHER);
  });

  it("can return several; tokens just vanish", async () => {
    const g = setup();
    await play(g);
    await F.pick(g, 1, ...units(g)[0].upgrades.filter(u => u.cardId !== C).map(u => u.playId));
    expect(me(g).hand.map(c => c.cardId)).toEqual([OTHER]);
    expect(F.upgradeIds(units(g)[0])).toEqual([C]);
  });

  it("is not offered when it is the only upgrade", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TOUGH));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
  });
});
