import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.hmw.giantGorax;

describe("HMW_188 Giant Gorax", () => {
  it("with an Endor base the opponent picks damage", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.hmw.shieldGeneratorComplex).WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(2, "damage");
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("or discards a card and a resource", async () => {
    const g = F.load(F.board().MyBase(Cards.bases.hmw.shieldGeneratorComplex).WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(2, "discard");
    await g.chooseCardFromHandAsync(2, 0);
    await g.chooseOptionAsync(2, g.state.player2.resources[0].playId);
    expect(g.state.player2.hand).toHaveLength(0);
    expect(g.state.player2.resources).toHaveLength(13);
  });
});
