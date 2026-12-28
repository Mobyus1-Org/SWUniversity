import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.twi.aFineAddition;

describe("TWI_040 A Fine Addition", () => {
  it("plays an upgrade from the opponent's discard after an enemy was defeated", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF).WithCardInDiscardForPlayer(2, Cards.upgrades.sor.academyTraining));
    g.state.roundState.cardsLeftPlayThisPhase.push({ fromPlayer: 2, cardId: MARINE, playId: "99", reason: "defeated" });
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, `d:${g.state.player2.discard[0].playId}`);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(F.upgradeIds(g.state.player1.groundArena[0])).toEqual([Cards.upgrades.sor.academyTraining]);
    expect(g.state.player1.resources.filter(r => !r.ready)).toHaveLength(2);
  });
});
