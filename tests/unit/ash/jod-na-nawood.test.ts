import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ash.jodNaNawood;

describe("ASH_219 Jod Na Nawood", () => {
  it("pays 4 to exhaust every unit in the chosen arena", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, Cards.units.ash.onyxCinder));
    await g.playCardFromHandAsync(1, 0);
    await F.yes(g, 1);
    await g.chooseOptionAsync(1, "ground");
    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(g.state.player2.spaceArena[0].ready).toBe(true);
  });

  it("can be declined", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    await g.playCardFromHandAsync(1, 0);
    await F.decline(g);
    expect(g.state.player2.groundArena[0].ready).toBe(true);
  });
});
