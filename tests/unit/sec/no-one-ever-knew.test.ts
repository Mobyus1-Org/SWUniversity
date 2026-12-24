import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Ground, cost 2, Command, Rebel
const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance, Rebel
const DELEGATE = Cards.units.sec.tradeFederationDelegates; // 3/4 Ground, Republic Official
type G = ReturnType<typeof F.load>;
const me = (g: G, p: 1 | 2 = 1) => (p === 1 ? g.state.player1 : g.state.player2);
const units = (g: G, p: 1 | 2 = 1) => me(g, p).groundArena;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.sec.noOneEverKnew;

describe("SEC_196 No One Ever Knew", () => {
  it("exhausts one enemy unit for each friendly Official unit", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, DELEGATE)
      .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE));
    await play(g);
    await F.pick(g, 1, units(g, 2)[1].playId);
    expect([units(g, 2)[0].ready, units(g, 2)[1].ready]).toEqual([true, false]);
  });

  it("with no Official unit nothing happens", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await play(g);
    expect(F.prompt(g)).toBeFalsy();
  });
});
