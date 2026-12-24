import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_229 Catch Unawares", () => {
  it("attacks with the defender at -4/-0", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.events.sec.catchUnawares));
    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect([g.state.player1.groundArena[0].damage, g.state.player2.groundArena[0].damage]).toEqual([0, 3]);
  });
});
