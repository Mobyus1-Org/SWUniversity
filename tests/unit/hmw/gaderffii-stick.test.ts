import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, power } from "../priority-fixtures";
import { UpgradeEligibleTargets } from "@/server/engine/card-db/upgrade-attach-restrictions";

// HMW_235 Gaderffii Stick (Upgrade, cost 1, +2/+1, Cunning)
//   "Attach to a non-Vehicle unit with 3 or less power."

const STICK = Cards.upgrades.hmw.gaderffiiStick;
const MARINE = Cards.units.sor.battlefieldMarine;   // 3/3 Ground
const WAMPA = Cards.units.sor.wampa;                // 4/5 Ground — too strong
const XWING = Cards.units.sor.allianceXWing;        // 2/3 Space Vehicle — right power, wrong type
const SWOOP = Cards.units.sor.swoopRacer;           // 4/3 Ground
const WEAKNESS = Cards.units.token.weakness;

const targets = (g: GameTestAdapter) => UpgradeEligibleTargets(STICK, g.state, 1);

describe("HMW_235 Gaderffii Stick", () => {
  it("may attach to a non-Vehicle unit with 3 or less power — either side", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, MARINE).Build());

    expect(targets(g).sort()).toEqual([g.state.player1.groundArena[0].playId, g.state.player2.groundArena[0].playId].sort());
  });

  it("excludes units with 4 or more power", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, WAMPA).WithGroundUnitForPlayer(1, SWOOP).Build());

    expect(targets(g)).toEqual([]);
  });

  it("excludes Vehicles even with low power", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithSpaceUnitForPlayer(1, XWING).Build());

    expect(targets(g)).toEqual([]);
  });

  it("uses CURRENT power: a 4-power unit shrunk to 3 by a Weakness token qualifies", () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithGroundUnitForPlayer(1, SWOOP).WithUpgradesOnGroundUnitForPlayer(1, 0, [{ cardId: WEAKNESS, playId: "@", owner: 1, controller: 1 }]).Build(),
    );

    expect(targets(g)).toEqual([g.state.player1.groundArena[0].playId]);
  });

  it("attached, it gives +2/+1", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, STICK).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await g.dispatchAsync(1, "choose-target", { targetPlayIds: [g.state.player1.groundArena[0].playId] });

    expect(power(g.state.player1.groundArena[0])).toBe(5);
  });
});
