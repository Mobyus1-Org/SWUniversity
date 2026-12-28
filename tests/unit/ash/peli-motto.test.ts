import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.ash.peliMotto;
const EVENT = Cards.events.sec.implicate;
import { aspectPenalty } from "@/server/engine/card-playability";

describe("ASH_212 Peli Motto", () => {
  it("ignores aspect penalties of the first non-unit card each phase only", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(aspectPenalty(g.state, 1, EVENT)).toBe(0);
    g.state.roundState.cardsPlayedThisPhase.push({ fromPlayer: 1, cardId: EVENT, playId: "x" });
    expect(aspectPenalty(g.state, 1, EVENT)).toBeGreaterThan(0);
  });

  it("does not waive a unit's penalty", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    expect(aspectPenalty(g.state, 1, Cards.units.sor.leiaOrgana)).toBeGreaterThan(0);
  });
});
