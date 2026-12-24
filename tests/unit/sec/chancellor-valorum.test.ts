import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, yes } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SEC_107 Chancellor Valorum", () => {
  it("may disclose CommandCommandCommand to resource when the attack ends", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.chancellorValorum).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(1, MARINE).WithCardInDeckForPlayer(1, BIG));
    const before = g.state.player1.resources.length;
    await attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 1);
    await g.chooseCardFromHandAsync(1, 2);
    expect(g.state.player1.resources).toHaveLength(before + 1);
  });
});
