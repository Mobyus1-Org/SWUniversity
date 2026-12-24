import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("SHD_157 Bo-Katan Kryze", () => {
  it("draws one for each base with 15 or more damage when defeated", async () => {
    const g = load(board().MyBase(Cards.bases.common.blue30HP, 15).TheirBase(Cards.bases.common.green30HP, 15).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, BIG).WithGroundUnitForPlayer(1, Cards.units.shd.boKatanKryze, true, 2).WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.hand).toHaveLength(2);
  });
});
