import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.ts26.encircle;
import { playCost } from "@/server/engine/card-playability";

describe("TS26_61 Encircle", () => {
  it("costs 1 less per friendly unit and has a friendly unit capture an enemy in its arena", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, CSF)
      .WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, Cards.units.ash.onyxCinder));
    const base = playCost(g.state, 1, C);
    expect(base).toBe(playCost(F.load(F.board()).state, 1, C) - 2);
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(F.prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(F.ids(g.state.player1.groundArena[0].captives)).toEqual([CSF]);
  });
});
