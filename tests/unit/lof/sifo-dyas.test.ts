import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.lof.sifoDyas;
import { DiscardPlayPermission } from "@/server/engine/card-playability";

describe("LOF_117 Sifo-Dyas", () => {
  it("When Defeated: discards Clones from the top 8 to play free", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C, true, 3).WithGroundUnitForPlayer(2, CSF).WithCardInDeckForPlayer(1, Cards.units.twi.phaseIClonetrooper));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, Cards.units.twi.phaseIClonetrooper));
    expect(DiscardPlayPermission(g.state, 1, g.state.player1.discard.find(c => c.cardId === Cards.units.twi.phaseIClonetrooper)!.playId)).toMatchObject({ free: true });
  });
});
