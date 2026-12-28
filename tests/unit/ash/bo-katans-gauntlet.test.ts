import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ash.boKatansGauntlet;

describe("ASH_063 Bo-Katan's Gauntlet", () => {
  it("gives other friendly non-token units a When Defeated that creates a Mandalorian", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(1);
    expect(g.state.player1.groundArena[0].cardId).not.toBe(MARINE);
  });
});
