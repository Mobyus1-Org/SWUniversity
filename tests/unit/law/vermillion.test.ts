import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.law.vermillion;

describe("LAW_215 Vermillion", () => {
  it("lets a chosen player play the revealed card free while the other gets Credits", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await g.chooseOptionAsync(1, "1");
    await g.chooseOptionAsync(1, "1");
    await F.yes(g, 1);
    expect(F.ids(g.state.player1.groundArena)).toEqual([CSF]);
    expect(g.state.player2.supplemental.creditTokens).toBe(4);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await g.chooseOptionAsync(1, "1");
    await g.chooseOptionAsync(1, "1");
    await F.decline(g);
    expect(g.state.player1.groundArena).toHaveLength(0);
    expect(g.state.player1.deck).toHaveLength(1);
  });
});
