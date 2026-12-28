import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.cantwellArrestorCruiser;
import { CanUnitReady } from "@/server/engine/core-functions";

describe("SEC_037 Cantwell Arrestor Cruiser", () => {
  it("discloses to exhaust an enemy that stays down while in play", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sec.imperialDarkTrooper).WithCardInHandForPlayer(1, CSF).WithCardInHandForPlayer(1, CSF)
      .WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    for (const i of [0, 1, 2]) if (F.prompt(g)?.type !== "Target" || i < 3) await g.revealFromHandAsync(1, [i]);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    const foe = g.state.player2.groundArena[0];
    expect(foe.ready).toBe(false);
    expect(CanUnitReady(g.state, foe)).toBe(false);
    g.state.player1.spaceArena = [];
    expect(CanUnitReady(g.state, foe)).toBe(true);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, Cards.units.sec.imperialDarkTrooper).WithCardInHandForPlayer(1, CSF).WithCardInHandForPlayer(1, CSF)
      .WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
