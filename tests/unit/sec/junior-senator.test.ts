import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, ids, decline } from "../priority-fixtures";
import { GameStateBuilder } from "@/server/engine/game-state-builder";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_200 Junior Senator", () => {
  it("may return a cheap upgrade to hand", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, MARINE).WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("SOR_054", 1)]).WithCardInHandForPlayer(1, Cards.units.sec.juniorSenator));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].upgrades[0].playId);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(0);
    expect(ids(g.state.player1.hand)).toEqual(["SOR_054"]);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, "SOR_095").WithUpgradesOnGroundUnitForPlayer(1, 0, [GameStateBuilder.Upgrade("SOR_054", 1)]).WithCardInHandForPlayer(1, "SEC_200"));
    await g.playCardFromHandAsync(1, 0);
    await decline(g);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(1);
  });
});
