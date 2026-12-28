import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.sec.whenHasBecomeNow;
const PLOT = Cards.units.sec.remoteEscortTank;

describe("SEC_245 When Has Become Now", () => {
  it("plays a Plot card from resources, then resources the top card", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).FillResourcesForPlayer(1, PLOT, 1).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, CSF));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseOptionAsync(1, g.state.player1.resources.find(r => r.cardId === PLOT)!.playId);
    expect(F.ids(g.state.player1.groundArena)).toEqual([PLOT]);
    expect(g.state.player1.resources.filter(r => r.cardId === CSF)).toHaveLength(1);
  });
});
