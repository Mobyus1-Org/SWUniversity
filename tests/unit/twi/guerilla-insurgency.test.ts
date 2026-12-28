import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const space = (g: G, p: 1 | 2 = 1) => me(g, p).spaceArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const discardAt = (g: G, idx: number, player: 1 | 2 = 1) => g.dispatchAsync(player, "choose-target", { targetIndices: [idx] });
const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2
const TOUGH = Cards.units.sor.consularSecurityForce; // 3/7 Ground
const XWING = Cards.units.token.xWing; // 2/2 Space


const C = Cards.events.twi.guerillaInsurgency;
// TWI_177 Guerilla Insurgency: "Each player defeats a resource they control and discards 2 cards from their hand. Deal 4 damage to each ground unit."
describe("TWI_177 Guerilla Insurgency", () => {
  it("does all three to both players", async () => {
    let b = F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, TOUGH).WithGroundUnitForPlayer(2, MARINE).WithSpaceUnitForPlayer(2, XWING);
    for (let i = 0; i < 3; i++) b = b.WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(2, MARINE);
    const g = F.load(b);
    await play(g);
    await discardAt(g, 0);
    await discardAt(g, 0);
    await discardAt(g, 0, 2);
    await discardAt(g, 0, 2);
    expect(me(g).resources).toHaveLength(13);
    expect(me(g, 2).resources).toHaveLength(13);
    expect(me(g).hand).toHaveLength(1);
    expect(me(g, 2).hand).toHaveLength(1);
    expect(units(g)[0].damage).toBe(4);
    expect(units(g, 2)).toHaveLength(0); // swept
    expect(space(g, 2)[0].damage).toBe(0);
  });

  it("works with empty hands", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    expect(units(g, 2)).toHaveLength(0);
    expect(F.prompt(g)).toBeFalsy();
  });
});
