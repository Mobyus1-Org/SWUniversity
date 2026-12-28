import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.rogueOne;

describe("LAW_119 Rogue One", () => {
  it("looks at the top 2 when a friendly unit is defeated", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, CSF)
      .WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId);
    await g.chooseDeckSearchAsync(1, []);
    expect(g.state.player1.deck).toHaveLength(2);
  });
});
