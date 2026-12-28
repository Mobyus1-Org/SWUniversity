import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.upgrades.law.salvagedBlaster;
import { DiscardPlayPermission } from "@/server/engine/card-playability";

describe("LAW_200 Salvaged Blaster", () => {
  it("can be played from the discard only if discarded this phase", () => {
    const g = F.load(F.board().WithCardInDiscardForPlayer(1, C));
    const playId = g.state.player1.discard[0].playId;
    expect(DiscardPlayPermission(g.state, 1, playId)).toBeNull();
    g.state.roundState.cardsDiscardedThisPhase.push({ player: 1, playId, from: "Hand", cardId: C } as never);
    expect(DiscardPlayPermission(g.state, 1, playId)).toEqual({ free: false });
  });
});
