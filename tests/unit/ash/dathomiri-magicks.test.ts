import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.ash.dathomiriMagicks;

describe("ASH_104 Dathomiri Magicks", () => {
  it("plays up to 3 cheap non-Vehicle units from the discard for free", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDiscardForPlayer(1, MARINE).WithCardInDiscardForPlayer(1, CSF));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, g.state.player1.discard.find(c => c.cardId === MARINE)!.playId);
    expect(F.ids(g.state.player1.groundArena)).toEqual([MARINE]);
  });
});
