import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.sec.sawGerrerasUWing;

describe("SEC_174 Saw Gerrera's U-Wing", () => {
  it("may attack with another Aggression unit after its attack", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.ts26.boKatanKryze).WithGroundUnitForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.yes(g, 1);
    expect(F.prompt(g)?.fromPlayIds).toEqual([g.state.player1.groundArena[0].playId]);
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(5);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.ts26.boKatanKryze).WithGroundUnitForPlayer(1, CSF));
    await F.attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await F.decline(g);
    expect(g.state.player1.groundArena[0].ready).toBe(true);
  });
});
