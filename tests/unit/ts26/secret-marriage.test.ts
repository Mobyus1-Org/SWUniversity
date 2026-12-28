import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.ts26.secretMarriage;
import { HasPlot } from "@/server/engine/card-db/keyword-dictionaries.ts/plot";

describe("TS26_46 Secret Marriage", () => {
  it("shields up to 2 non-Vehicle units and draws if one is an enemy", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF)
      .WithCardInDeckForPlayer(1, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
    expect(g.state.player2.groundArena[0].upgrades).toHaveLength(1);
    expect(g.state.player1.hand).toHaveLength(1);
  });

  it("draws nothing for friendly shields, and has Plot", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithCardInDeckForPlayer(1, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(HasPlot(C)).toBe(true);
    expect(HasPlot(Cards.units.sec.talaDurith)).toBe(true);
  });
});
