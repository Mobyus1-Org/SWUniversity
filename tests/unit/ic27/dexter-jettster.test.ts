import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ic27.dexterJettster;

describe("IC27_049 Dexter Jettster", () => {
  it("may pay 1 to look at the top 3 and reorder", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.yes(g, 1);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, CSF));
    expect(g.state.player1.deck.at(-1)?.cardId).toBe(CSF);
    expect(g.state.player2.base.damage).toBe(2);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.decline(g);
    expect(g.state.player1.resources.every(r => r.ready)).toBe(true);
  });
});
