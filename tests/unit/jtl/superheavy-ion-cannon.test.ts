import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick, assignIndirect, power } from "../priority-fixtures";
import { UpgradeEligibleTargets } from "@/server/engine/card-db/upgrade-attach-restrictions";
import { Unit } from "@/server/engine/unit";

// JTL_227 Superheavy Ion Cannon (Upgrade, cost 2, +0/+3, Cunning)
//   "Attach to a Capital Ship or Transport unit. Attached unit gains: 'On Attack: You may exhaust a
//    non-leader unit the defending player controls. If you do, deal indirect damage equal to its
//    power to that player.'"

const CANNON = Cards.upgrades.jtl.superheavyIonCannon;
const up = (cardId: string, owner: 1 | 2) => ({ cardId, playId: "@", owner, controller: owner });
const CAPITAL = Cards.units.jtl.dorneanGunship;        // Capital Ship, 4/6 Space
const TRANSPORT = Cards.units.hmw.peltaReliefFrigate;  // Transport
const FIGHTER = Cards.units.sor.allianceXWing;         // Fighter — neither
const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;     // 3 power

describe("JTL_227 Superheavy Ion Cannon", () => {
  it("attaches only to a Capital Ship or a Transport", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithSpaceUnitForPlayer(1, CAPITAL).WithSpaceUnitForPlayer(1, TRANSPORT).WithSpaceUnitForPlayer(1, FIGHTER).WithGroundUnitForPlayer(1, MARINE).Build());

    const [capital, transport] = g.state.player1.spaceArena.map(u => u.playId);
    expect(UpgradeEligibleTargets(CANNON, g.state, 1).sort()).toEqual([capital, transport].sort());
  });

  it("gives +0/+3", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithSpaceUnitForPlayer(1, CAPITAL).WithUpgradesOnSpaceUnitForPlayer(1, 0, [up(CANNON, 1)]).Build());

    expect(Unit.FromInterface(g.state.player1.spaceArena[0]).CurrentHP()).toBe(9);
    expect(power(g.state.player1.spaceArena[0])).toBe(4);
  });

  const armed = () => board().WithSpaceUnitForPlayer(1, CAPITAL).WithUpgradesOnSpaceUnitForPlayer(1, 0, [up(CANNON, 1)]).WithGroundUnitForPlayer(2, CSF);

  it("On Attack: exhaust a ready enemy non-leader unit, then indirect damage equal to ITS power", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(armed().Build());

    await g.attackWithSpaceUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    await assignIndirect(g, 2, ["player2.base", 3]); // the CSF's power

    expect(g.state.player2.groundArena[0].ready).toBe(false);
    expect(g.state.player2.base.damage).toBe(3 + 4); // indirect + the attack itself
  });

  it("declining exhausts nothing and deals no indirect damage", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(armed().Build());

    await g.attackWithSpaceUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player2.groundArena[0].ready).toBe(true);
    expect(g.state.player2.base.damage).toBe(4);
  });

  it("with no ready enemy non-leader unit there is no offer", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithSpaceUnitForPlayer(1, CAPITAL).WithUpgradesOnSpaceUnitForPlayer(1, 0, [up(CANNON, 1)]).WithGroundUnitForPlayer(2, CSF, false).Build());

    await g.attackWithSpaceUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);

    expect(prompt(g)).toBeUndefined();
  });
});
