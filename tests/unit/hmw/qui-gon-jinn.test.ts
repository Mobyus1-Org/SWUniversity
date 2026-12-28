import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.hmw.quiGonJinn;

describe("HMW_078 Qui-Gon Jinn", () => {
  it("may defeat a unit that attacked your base this phase", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(1, C));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.groundArena).toHaveLength(1);
  });

  it("offers nothing when no unit attacked your base", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeUndefined();
  });

  it("defeats itself too when the unit it defeats is a leader unit", async () => {
    const g = F.load(F.board().WithActivePlayer(2).TheirLeader(Cards.leaders.sor.sabineWren, true, true)
      .WithGroundUnitForPlayer(2, Cards.leaders.sor.sabineWren).WithCardInHandForPlayer(1, C));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(g.state.player1.groundArena).toHaveLength(0);
  });
});
