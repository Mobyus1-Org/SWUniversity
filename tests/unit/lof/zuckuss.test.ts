import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.lof.zuckuss;
const name = (g: ReturnType<typeof F.load>, title: string, player: 1 | 2 = 1) => F.pick(g, player, title);

describe("LOF_204 Zuckuss", () => {
  it("On Attack: +4/+0 when the discarded card has the named title", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(2, MARINE));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await name(g, "Battlefield Marine");
    expect(F.ids(g.state.player2.discard)).toEqual([MARINE]);
    expect(g.state.player2.base.damage).toBe(8);
    expect(F.power(g.state.player1.groundArena[0])).toBe(4);
  });

  it("no bonus on a miss or an empty deck", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await F.attack(g, 1, g.state.player1.groundArena[0].playId, "base");
    await name(g, "Battlefield Marine");
    expect(g.state.player2.base.damage).toBe(4);
  });
});
