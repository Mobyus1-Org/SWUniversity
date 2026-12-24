import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, ids, upgradeIds } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const XP = Cards.upgrades.token.experience;

describe("LOF_125 The Burden of Masters", () => {
  it("bottoms a Force unit, then plays a unit with 2 Experience", async () => {
    const g = load(board().WithCardInDiscardForPlayer(1, "LOF_146").WithCardInHandForPlayer(1, Cards.events.lof.theBurdenOfMasters).WithCardInHandForPlayer(1, MARINE));
    await g.playCardFromHandAsync(1, 0);
    const force = g.state.player1.discard.find(c => c.cardId === "LOF_146")!.playId;
    await pick(g, 1, force);
    expect(ids(g.state.player1.deck)).toEqual(["LOF_146"]);
    await g.chooseCardFromHandAsync(1, 0);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([XP, XP]);
  });
});
