import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.lof.followingThePath;
const FORCE = Cards.units.sor.obiWanKenobi;

describe("LOF_103 Following the Path", () => {
  it("puts up to 2 Force units from the top 8 on top of the deck", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInDeckForPlayer(1, FORCE).WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseDeckSearchAsync(1, F.searchIdsFor(g, FORCE));
    expect(g.state.player1.deck.at(-1)?.cardId).toBe(FORCE);
    expect(g.state.player1.deck).toHaveLength(3);
  });
});
