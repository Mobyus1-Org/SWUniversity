import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.twi.aidFromTheInnocent;
const HERO = Cards.events.sor.sparkOfRebellion;
import { DiscardPlayPermission } from "@/server/engine/card-playability";

describe("TWI_201 Aid from the Innocent", () => {
  it("discards 2 Heroism non-unit cards you may play for 2 less", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, Cards.events.twi.iHaveTheHighGround).WithCardInDeckForPlayer(1, Cards.events.lof.psychometry).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, Cards.events.sor.sparkOfRebellion));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchChoices(g).filter(c => c.cardId === HERO).map(c => c.tempId));
    const card = g.state.player1.discard.find(c => c.cardId === HERO)!;
    expect(DiscardPlayPermission(g.state, 1, card.playId)).toMatchObject({ discount: 2 });
  });
});
