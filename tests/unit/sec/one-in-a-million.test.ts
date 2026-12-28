import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.sec.oneInAMillion;
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";
import { oneInAMillionTargets as resolveWhenPlayedAmbient } from "@/server/engine/actions/when-played";

describe("SEC_053 One in a Million", () => {
  it("defeats a unit whose power and HP equal your ready resources, only via Plot", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C));
    await g.playCardFromHandAsync(1, 0);
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(HasPlot(C)).toBe(true);
    const pick = F.load(F.board().WithGroundUnitForPlayer(2, MARINE));
    for (const [i, r] of pick.state.player1.resources.entries()) r.ready = i < 3;
    expect(resolveWhenPlayedAmbient(pick.state, C, 1)).toMatchObject({ fromPlayIds: [pick.state.player2.groundArena[0].playId] });
  });
});
