import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ts26.fortuneAndGlory;

describe("TS26_27 Fortune and Glory", () => {
  it("captures a non-leader unit when played", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(F.ids(g.state.player1.spaceArena[0].captives)).toEqual([CSF]);
  });

  it("gives the opponent a capture as its bounty", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(2, C, true, 4).WithSpaceUnitForPlayer(1, Cards.units.ash.onyxCinder).WithGroundUnitForPlayer(2, CSF));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    await F.yes(g, 1);
    await F.pick(g, 1, g.state.player1.spaceArena[0].playId);
    await F.pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(F.ids(g.state.player1.spaceArena[0].captives)).toEqual([CSF]);
  });
});
