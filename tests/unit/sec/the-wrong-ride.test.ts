import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";
import * as F from "../priority-fixtures";

type G = ReturnType<typeof F.load>;
const play = (g: G) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.sec.theWrongRide;

describe("SEC_235 The Wrong Ride", () => {
  it("exhausts 2 enemy resources and has Plot", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await play(g);
    expect(g.state.player2.resources.filter(r => !r.ready)).toHaveLength(2);
    expect(HasPlot(C)).toBe(true);
  });
});
