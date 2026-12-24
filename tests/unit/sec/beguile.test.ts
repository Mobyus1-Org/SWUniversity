import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_233 Beguile", () => {
  it("looks at the hand, then returns a cheap enemy unit", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.sec.beguile));
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(1, "choose-target", {});
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player2.hand)).toEqual([BIG, MARINE]);
  });
});
