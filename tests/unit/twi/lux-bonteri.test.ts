import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.twi.luxBonteri;

describe("TWI_210 Lux Bonteri", () => {
  it("may exhaust a unit when the opponent pays less than a card's cost", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF));
    g.state.player2.supplemental.creditTokens = 1;
    await g.playCardFromHandAsync(2, 0);
    await F.yes(g, 2);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(1, C).WithCardInHandForPlayer(2, MARINE).WithGroundUnitForPlayer(2, CSF));
    g.state.player2.supplemental.creditTokens = 1;
    await g.playCardFromHandAsync(2, 0);
    await F.yes(g, 2);
    await F.decline(g);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
