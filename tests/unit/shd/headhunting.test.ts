import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.events.shd.headhunting;
import { CardPower } from "@/server/engine/card-db/generated";

describe("SHD_145 Headhunting", () => {
  it("attacks with up to 3 units, never a base, Bounty Hunters +2/+0", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.c26.zamWesell).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(F.prompt(g)?.fromPlayIds).toHaveLength(1);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena[0].damage).toBe(CardPower(Cards.units.c26.zamWesell) + 2);
    expect(g.state.player2.base.damage).toBe(0);
  });

  it("may attack with none", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    expect(g.lastDispatchResponse?.resolutionNeeded).toMatchObject({ optional: true }); // the screen's "Choose nothing"
    await F.chooseNothing(g);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
});
