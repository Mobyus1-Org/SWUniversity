import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.shd.firstLight;

describe("SHD_036 First Light", () => {
  it("smuggles for 7 by dealing 4 damage to a friendly unit", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, CSF).FillResourcesForPlayer(1, C, 1).WithCardInDeckForPlayer(1, MARINE));
    const res = g.state.player1.resources.find(r => r.cardId === C)!;
    await g.dispatchAsync(1, "play-smuggle", { playId: res.playId });
    await F.pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].damage).toBe(4);
    expect(F.ids(g.state.player1.spaceArena)).toEqual([C]);
  });

  it("cannot be smuggled with no friendly unit", async () => {
    const g = F.load(F.board().FillResourcesForPlayer(1, C, 1).WithCardInDeckForPlayer(1, MARINE));
    const res = g.state.player1.resources.find(r => r.cardId === C)!;
    await g.dispatchAsync(1, "play-smuggle", { playId: res.playId });
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
    expect(g.state.player1.spaceArena).toHaveLength(0);
  });
});
