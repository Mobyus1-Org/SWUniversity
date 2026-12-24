import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, prompt, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_253 Covert Operative", () => {
  it("captures an enemy non-leader unit costing 2 or less", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(2, BIG).WithCardInHandForPlayer(1, Cards.units.sec.covertOperative));
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player2.groundArena)).toEqual([BIG]);
    expect(g.state.player1.groundArena[0].captives).toHaveLength(1);
  });
});
