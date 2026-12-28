import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ts26.motherTalzin;
import { DiscardPlayPermission } from "@/server/engine/card-playability";

describe("TS26_26 Mother Talzin", () => {
  it("When Defeated: discards from their hand, they draw, a unit may be played", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C, true, 3).WithGroundUnitForPlayer(2, CSF).WithCardInHandForPlayer(2, MARINE).WithCardInDeckForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await g.chooseCardFromHandAsync(1, 0);
    expect(F.ids(g.state.player2.hand)).toEqual([CSF]);
    expect(DiscardPlayPermission(g.state, 1, g.state.player2.discard.find(c => c.cardId === MARINE)!.playId)).toMatchObject({ ignoreAspect: true });
  });
});
