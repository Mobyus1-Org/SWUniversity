import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.sec.grandMoffTarkin;

describe("SEC_192 Grand Moff Tarkin", () => {
  it("takes an enemy Vehicle until he leaves play", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithSpaceUnitForPlayer(2, Cards.units.sor.tieLnFighter).WithCardInHandForPlayer(2, Cards.events.sec.reliefRequest));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.spaceArena[0].playId);
    expect(g.state.player1.spaceArena).toHaveLength(1);
    g.state.player1.groundArena[0].damage = 5;
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "initiate-attack", { playId: g.state.player1.spaceArena[0].playId });
    expect(g.state.player1.spaceArena).toHaveLength(1);
  });
});
