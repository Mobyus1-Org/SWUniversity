import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.sec.obiWanKenobi;
import { DiscardPlayPermission } from "@/server/engine/card-playability";

describe("SEC_205 Obi-Wan Kenobi", () => {
  it("discards from the defender's deck and lets you play it", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    const card = g.state.player2.discard[0];
    expect(card.cardId).toBe(MARINE);
    expect(DiscardPlayPermission(g.state, 1, card.playId)).toMatchObject({ free: false, ignoreAspect: true });
  });
});
