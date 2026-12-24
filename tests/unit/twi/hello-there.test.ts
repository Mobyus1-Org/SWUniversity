import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const units = (g: ReturnType<typeof F.load>, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2).groundArena;
const offered = (g: ReturnType<typeof F.load>) => F.prompt(g)?.fromPlayIds ?? [];
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.twi.helloThere;

describe("TWI_052 Hello There", () => {
  it("gives a unit that entered play this phase -4/-4, and offers no older unit", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(2, MARINE)
      .WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(2, 0);
    await play(g);
    const entered = units(g, 2)[1].playId;
    expect(offered(g)).toEqual([entered]);
    await F.pick(g, 1, entered);
    expect(units(g, 2).map(u => u.cardId)).toEqual([CSF]);
  });
});
