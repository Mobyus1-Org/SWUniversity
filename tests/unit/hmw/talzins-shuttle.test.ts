import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const space = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground


const C = Cards.units.hmw.talzinsShuttle;
const WEAK = Cards.units.token.weakness;
// HMW_040 Talzin's Shuttle: "Raid 1. When Played: If an opponent played 2 or more cards this phase, you may give 2 Weakness tokens to a unit."
describe("HMW_040 Talzin's Shuttle", () => {
  const played = (g: G, n: number) => { for (let i = 0; i < n; i++) g.state.roundState.cardsPlayedThisPhase.push({ fromPlayer: 2, cardId: MARINE, playId: `p${i}` }); };
  const setup = () => F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, TOUGH));

  it("has Raid 1", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C));
    await F.attack(g, 1, space(g)[0].playId, "base");
    expect(me(g, 2).base.damage).toBe(3);
  });

  it("after an opponent played 2 cards, may give 2 Weakness tokens", async () => {
    const g = setup();
    played(g, 2);
    await play(g);
    await F.yes(g, 1);
    await F.pick(g, 1, units(g, 2)[0].playId);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([WEAK, WEAK]);
  });

  it("may be declined", async () => {
    const g = setup();
    played(g, 2);
    await play(g);
    await F.decline(g);
    expect(F.upgradeIds(units(g, 2)[0])).toEqual([]);
  });

  it("not offered after only 1 card", async () => {
    const g = setup();
    played(g, 1);
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
  });
});
