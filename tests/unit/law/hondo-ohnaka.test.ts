import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.hondoOhnaka;
import { PeekableTopCard } from "@/server/engine/top-deck-peek";

describe("LAW_094 Hondo Ohnaka", () => {
  it("plays the top card once each round, and lets you look at it", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    expect(PeekableTopCard(g.state.player1)?.cardId).toBe(MARINE);
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.groundArena[0].playId });
    expect(g.state.player1.groundArena).toHaveLength(2);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.groundArena[0].playId });
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
  });
});
