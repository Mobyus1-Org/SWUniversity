import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.lof.premonitionOfDoom;

describe("LOF_203 Premonition of Doom", () => {
  it("exhausts all units the next time you take the initiative", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "claim-initiative", {});
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });
});
