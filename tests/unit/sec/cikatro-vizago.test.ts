import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.cikatroVizago;

describe("SEC_218 Cikatro Vizago", () => {
  it("draws the revealed card unless the opponent pays 1", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.decline(g, 2);
    expect(F.ids(g.state.player1.hand)).toEqual([CSF]);
    expect(g.state.player2.base.damage).toBe(3);
  });

  it("does not draw when they pay", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await F.yes(g, 2);
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player2.resources.filter(r => !r.ready)).toHaveLength(1);
  });
});
