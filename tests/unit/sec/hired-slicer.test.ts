import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.hiredSlicer;

describe("SEC_220 Hired Slicer", () => {
  it("reveals 2 and may exhaust a unit sharing a Trait", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(1, "1");
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(g.state.player1.deck.at(-1)?.cardId).toBe(CSF);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(2, MARINE).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await g.chooseOptionAsync(1, "1");
    await F.decline(g);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
