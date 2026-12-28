import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.sec.implicate;
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";

describe("SEC_231 Implicate", () => {
  it("grants Sentinel and a Spy when attacked", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(HasSentinel(CSF, g.state.player1.groundArena[0].playId, 1)).toBe(true);
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena).toHaveLength(2);
  });
});
