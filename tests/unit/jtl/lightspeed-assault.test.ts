import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, assignIndirect, ids } from "../priority-fixtures";

// JTL_127 Lightspeed Assault (Event, cost 2, Command, Gambit)
//   "Defeat a friendly space unit and deal damage equal to its power to an enemy space unit. If you
//    do, deal indirect damage equal to the enemy unit's power to its controller."

const ASSAULT = Cards.events.jtl.lightspeedAssault;
const GUNSHIP = Cards.units.jtl.dorneanGunship;         // 4/6 Space — the sacrifice (power 4)
const XWING = Cards.units.sor.allianceXWing;            // 2/3 Space — enemy target, power 2
const MARINE = Cards.units.sor.battlefieldMarine;
const SHIELD = Cards.upgrades.token.shield;

const setup = () => board().WithCardInHandForPlayer(1, ASSAULT).WithSpaceUnitForPlayer(1, GUNSHIP).WithSpaceUnitForPlayer(2, XWING);

describe("JTL_127 Lightspeed Assault", () => {
  it("defeats the friendly space unit, hits the enemy space unit for ITS power, then indirect = the enemy's power", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    expect(g.state.player1.spaceArena).toHaveLength(0); // sacrificed
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player2.spaceArena[0].playId);

    // 4 damage kills the 2/3 X-Wing; its power (2) is the indirect damage, assigned by its controller.
    expect(g.state.player2.spaceArena).toHaveLength(0);
    await assignIndirect(g, 2, ["player2.base", 2]);
    expect(g.state.player2.base.damage).toBe(2);
  });

  it("offers only FRIENDLY space units to defeat (never a ground unit)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player1.spaceArena[0].playId]);
  });

  it("offers only ENEMY space units to damage", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithSpaceUnitForPlayer(1, XWING).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.spaceArena[0].playId); // sacrifice the Gunship
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.spaceArena[0].playId]);
  });

  it("damage that is prevented (a Shield) is not 'dealt', so no indirect damage follows", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().WithUpgradesOnSpaceUnitForPlayer(2, 0, [{ cardId: SHIELD, playId: "@", owner: 2, controller: 2 }]).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.spaceArena[0].playId);
    await pick(g, 1, g.state.player2.spaceArena[0].playId);

    expect(ids(g.state.player2.spaceArena)).toEqual([XWING]); // Shield absorbed the damage
    expect(prompt(g)).toBeUndefined();
    expect(g.state.player2.base.damage).toBe(0);
  });

  it("with no enemy space unit the sacrifice still happens but nothing else", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, ASSAULT).WithSpaceUnitForPlayer(1, GUNSHIP).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, g.state.player1.spaceArena[0].playId);

    expect(g.state.player1.spaceArena).toHaveLength(0);
    expect(prompt(g)).toBeUndefined();
  });
});
