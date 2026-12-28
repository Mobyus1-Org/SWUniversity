import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.sec.fullyArmedAndOperational;
import { HasAmbush } from "@/server/engine/card-db/keyword-dictionaries.ts/ambush";
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";

describe("SEC_194 Fully Armed and Operational", () => {
  it("plays a unit with Ambush after the opponent attacked your base last action", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, CSF));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    await g.playCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 0);
    expect(HasAmbush(CSF, g.state.player1.groundArena[0].playId, undefined, 1)).toBe(true);
  });

  it("does nothing otherwise, and has Plot", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, CSF));
    await g.playCardFromHandAsync(1, 0);
    expect(F.prompt(g)).toBeUndefined();
    expect(HasPlot(C)).toBe(true);
  });
});
