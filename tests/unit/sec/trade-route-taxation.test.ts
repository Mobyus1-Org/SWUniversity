import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.sec.tradeRouteTaxation;
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";

describe("SEC_126 Trade Route Taxation", () => {
  it("stops an opponent with fewer units playing events, and has Plot", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(2, Cards.events.lof.goIntoHiding));
    await g.playCardFromHandAsync(1, 0);
    await g.playCardFromHandAsync(2, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(HasPlot(C)).toBe(true);
  });
});
