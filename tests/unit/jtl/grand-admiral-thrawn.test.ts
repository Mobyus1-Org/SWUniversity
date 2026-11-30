import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { GameStateBuilder } from "@/server/engine/game-state-builder";
import { Cards } from "../../card-helpers";

// JTL_002 Grand Admiral Thrawn — ...How Unfortunate (4/7 Ground, Vigilance/Villainy, cost 6)
// Leader:   "When you use a 'When Defeated' ability: You may exhaust this leader.
//            If you do, use that ability again."
// Deployed: "When you use a 'When Defeated' ability: You may use that ability again.
//            Use this ability only once each round."
//
// K-2SO (SOR_145) is the test subject: "When Defeated: For each opponent, choose one:
// deal 3 damage to that player's base, or that player discards a card from their hand."

function baseSetup() {
  return new GameStateBuilder()
    .MyBase(Cards.bases.common.green30HP)
    .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn)
    .TheirBase(Cards.bases.common.green30HP)
    .TheirLeader(Cards.leaders.sor.sabineWren)
    .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 20)
    .FillResourcesForPlayer(2, Cards.units.sor.battlefieldMarine, 20)
    .WithGroundUnitForPlayer(1, Cards.units.sor.k2so) // your unit → its WD ability is YOURS
    .WithCardInHandForPlayer(2, Cards.events.sor.vanquish); // player 2 kills it
}

describe("JTL_002 Grand Admiral Thrawn — Leader ability", () => {
  it("exhausts the leader to use a When Defeated ability a second time", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(baseSetup().WithActivePlayer(2).Build());
    expect(g.state.player1.leader.ready).toBe(true);

    await g.playCardFromHandAsync(2, 0); // Vanquish
    await g.chooseGroundUnitAsync(1, 0); // defeat K-2SO

    // First use of K-2SO's When Defeated.
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");
    // Thrawn: "You may exhaust this leader. If you do, use that ability again."
    await g.chooseYesAsync(1);
    // Second use of the same ability.
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");

    expect(g.state.player2.base.damage).toBe(6); // 3 + 3 — the ability was used twice
    expect(g.state.player1.leader.ready).toBe(false); // exhausted as the cost
  });

  it("declining uses the ability only once and leaves the leader ready", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(baseSetup().WithActivePlayer(2).Build());

    await g.playCardFromHandAsync(2, 0);
    await g.chooseGroundUnitAsync(1, 0);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");

    // The Thrawn prompt must actually appear, or "No" would be a silent no-op.
    expect(g.lastDispatchResponse?.resolutionNeeded?.type).toBe("Option");
    await g.chooseNoAsync(1);

    expect(g.state.player2.base.damage).toBe(3); // used once
    expect(g.state.player1.leader.ready).toBe(true); // not exhausted
  });

  it("the second use is a fresh choice — you may pick the other mode", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      baseSetup()
        .WithActivePlayer(2)
        .WithCardInHandForPlayer(2, Cards.units.sor.battlefieldMarine) // something to discard
        .Build(),
    );

    await g.playCardFromHandAsync(2, 0);
    await g.chooseGroundUnitAsync(1, 0);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3"); // first: damage
    await g.chooseYesAsync(1);
    await g.chooseOptionAsync(1, "player_discards_from_hand=2,1"); // second: discard instead
    await g.chooseCardFromHandAsync(2, 0);

    expect(g.state.player2.base.damage).toBe(3); // only the first mode dealt damage
    expect(g.state.player2.hand).toHaveLength(0); // and the second made them discard
  });

  it("is not offered when the leader is already exhausted (it is the cost)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      baseSetup()
        .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn, false) // exhausted
        .WithActivePlayer(2)
        .Build(),
    );

    await g.playCardFromHandAsync(2, 0);
    await g.chooseGroundUnitAsync(1, 0);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");

    expect(g.state.player2.base.damage).toBe(3); // used once, no replay offered
    expect(g.lastDispatchResponse?.resolutionNeeded).toBeUndefined();
  });

  it("does not trigger off an OPPONENT's When Defeated ability", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      new GameStateBuilder()
        .MyBase(Cards.bases.common.green30HP)
        .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn)
        .TheirBase(Cards.bases.common.green30HP)
        .TheirLeader(Cards.leaders.sor.sabineWren)
        .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 20)
        .WithGroundUnitForPlayer(2, Cards.units.sor.k2so) // THEIR unit → THEIR ability
        .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
        .Build(),
    );

    await g.playCardFromHandAsync(1, 0);
    await g.chooseGroundUnitAsync(2, 0);
    await g.chooseOptionAsync(2, "deal_base_damage=1,3"); // player 2 aims K-2SO at player 1

    expect(g.state.player1.base.damage).toBe(3); // used once
    expect(g.state.player1.leader.ready).toBe(true); // Thrawn was never offered
  });
});

describe("JTL_002 Grand Admiral Thrawn — Epic Action", () => {
  it("deploys when you control 6 or more resources", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      new GameStateBuilder()
        .MyBase(Cards.bases.common.green30HP)
        .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn)
        .TheirBase(Cards.bases.common.green30HP)
        .TheirLeader(Cards.leaders.sor.sabineWren)
        .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 6)
        .Build(),
    );

    await g.deployLeaderAsync(1);

    expect(g.state.player1.leader.deployed).toBe(true);
    expect(
      g.state.player1.groundArena.some(u => u.cardId === Cards.leaders.jtl.grandAdmiralThrawn),
    ).toBe(true);
  });

  it("cannot deploy with fewer than 6 resources", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      new GameStateBuilder()
        .MyBase(Cards.bases.common.green30HP)
        .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn)
        .TheirBase(Cards.bases.common.green30HP)
        .TheirLeader(Cards.leaders.sor.sabineWren)
        .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 5)
        .Build(),
    );

    const result = await g.deployLeaderAsync(1);

    expect(result.lastDispatchResponse?.invalidAction).toBe(true);
    expect(g.state.player1.leader.deployed).toBe(false);
  });
});

describe("JTL_002 Grand Admiral Thrawn — Deployed leader unit", () => {
  function deployedSetup() {
    return new GameStateBuilder()
      .MyBase(Cards.bases.common.green30HP)
      .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn, true, true) // deployed
      .TheirBase(Cards.bases.common.green30HP)
      .TheirLeader(Cards.leaders.sor.sabineWren)
      .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 20)
      .FillResourcesForPlayer(2, Cards.units.sor.battlefieldMarine, 20)
      .WithGroundUnitForPlayer(1, Cards.units.sor.k2so)
      .WithCardInHandForPlayer(2, Cards.events.sor.vanquish)
      .WithActivePlayer(2);
  }

  it("replays a When Defeated ability without exhausting anything", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(deployedSetup().Build());

    await g.playCardFromHandAsync(2, 0);
    await g.chooseGroundUnitAsync(1, 0);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");
    await g.chooseYesAsync(1);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");

    expect(g.state.player2.base.damage).toBe(6); // used twice
    expect(g.state.player1.leader.ready).toBe(true); // no exhaust cost when deployed
  });

  it("can only be used once each round", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      deployedSetup()
        .WithGroundUnitForPlayer(1, Cards.units.sor.k2so) // a SECOND K-2SO
        .WithCardInHandForPlayer(2, Cards.events.sor.vanquish) // and a second Vanquish
        .Build(),
    );

    // First K-2SO dies → Thrawn replays.
    await g.playCardFromHandAsync(2, 0);
    await g.chooseGroundUnitAsync(1, 0);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");
    await g.chooseYesAsync(1);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");
    expect(g.state.player2.base.damage).toBe(6);

    // Second K-2SO dies this same round → no replay offered.
    await g.dispatchAsync(1, "pass-action", {});
    await g.playCardFromHandAsync(2, 0);
    await g.chooseGroundUnitAsync(1, 0);
    await g.chooseOptionAsync(1, "deal_base_damage=2,3");

    expect(g.state.player2.base.damage).toBe(9); // 6 + 3 only — used once, not replayed
    expect(g.lastDispatchResponse?.resolutionNeeded).toBeUndefined();
  });
});

describe("JTL_002 Grand Admiral Thrawn — two When Defeated abilities at once", () => {
  // Superlaser Blast defeats both K-2SOs together, so both When Defeated abilities (and both
  // Thrawn offers) are queued before either is answered. The cost / once-a-round limit has to be
  // re-checked when the second offer comes up — answering Yes to the first spends it.
  function wipeSetup(deployed: boolean) {
    return new GameStateBuilder()
      .MyBase(Cards.bases.common.green30HP)
      .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn, true, deployed)
      .TheirBase(Cards.bases.common.green30HP)
      .TheirLeader(Cards.leaders.sor.sabineWren)
      .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 20)
      .FillResourcesForPlayer(2, Cards.units.sor.battlefieldMarine, 20)
      .WithGroundUnitForPlayer(1, Cards.units.sor.k2so)
      .WithGroundUnitForPlayer(1, Cards.units.sor.k2so)
      .WithCardInHandForPlayer(2, Cards.events.sor.superlaserBlast)
      .WithActivePlayer(2);
  }

  /** Answers every prompt the wipe raises, saying `thrawnAnswer` whenever Thrawn is offered. */
  async function drive(g: GameTestAdapter, thrawnAnswer: "yes" | "no") {
    let thrawnOffers = 0;
    for (let i = 0; i < 12 && g.lastDispatchResponse?.resolutionNeeded; i++) {
      const needed = g.lastDispatchResponse.resolutionNeeded as { type: string; options?: string[] };
      if (needed.type !== "Option") break;
      const opts = needed.options ?? [];
      if (opts.includes("Yes") && opts.includes("No")) {
        thrawnOffers++;
        if (thrawnAnswer === "yes") await g.chooseYesAsync(1); else await g.chooseNoAsync(1);
      } else {
        await g.chooseOptionAsync(1, opts.find(o => o.startsWith("deal_base_damage")) ?? opts[0]);
      }
    }
    return thrawnOffers;
  }

  it("leader side: exhausting for the first replay means the second unit's offer is not made", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(wipeSetup(false).Build());
    await g.playCardFromHandAsync(2, 0);

    const offers = await drive(g, "yes");

    expect(offers).toBe(1);
    expect(g.state.player1.leader.ready).toBe(false);
    // 2 K-2SOs used once each (3 + 3) plus ONE replay (3) = 9, never 12.
    expect(g.state.player2.base.damage).toBe(9);
  });

  it("deployed side: once each round holds across simultaneous defeats", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(wipeSetup(true).Build());
    await g.playCardFromHandAsync(2, 0);

    const offers = await drive(g, "yes");

    expect(offers).toBe(1);
    expect(g.state.player2.base.damage).toBe(9);
  });

  it("control: declining the first offer leaves the second one available", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(wipeSetup(false).Build());
    await g.playCardFromHandAsync(2, 0);

    const offers = await drive(g, "no");

    expect(offers).toBe(2);
    expect(g.state.player1.leader.ready).toBe(true);
  });
});

describe("JTL_002 Grand Admiral Thrawn — nested When Defeated (Faulty Programming)", () => {
  // The Droid Missile Platform's When Defeated is still waiting for its Thrawn offer when its
  // indirect damage kills an OOM-Series Officer. The Officer's offer comes up first; once Thrawn
  // has paid for it, the Platform's already-built offer must not be answerable a second time.
  function nestedSetup(deployed: boolean) {
    return new GameStateBuilder()
      .MyBase(Cards.bases.common.green30HP)
      .MyLeader(Cards.leaders.jtl.grandAdmiralThrawn, true, deployed)
      .TheirBase(Cards.bases.common.green30HP)
      .TheirLeader(Cards.leaders.sor.sabineWren)
      .FillResourcesForPlayer(1, Cards.units.sor.battlefieldMarine, 20)
      .WithSpaceUnitForPlayer(1, Cards.units.jtl.droidMissilePlatform)
      .WithGroundUnitForPlayer(1, Cards.units.twi.oomSeriesOfficer)
      .WithCardInHandForPlayer(1, Cards.events.sor.vanquish)
      .WithActivePlayer(1);
  }

  async function runNested(deployed: boolean) {
    const g = new GameTestAdapter();
    const s = nestedSetup(deployed).Build();
    g.loadNewState(s);
    await g.playCardFromHandAsync(1, 0);
    await g.chooseSpaceUnitAsync(1, 0); // Vanquish my own Platform
    await g.dispatchAsync(1, "choose-option", { option: "Yourself" });
    // 1 damage kills the 2/1 Officer (its When Defeated nests inside the Platform's); 2 to my base.
    await g.dispatchAsync(1, "choose-target", { spreadDamageAssignments: [
      { playId: "player1.base", damage: 2 },
      { playId: s.player1.groundArena[0].playId, damage: 1 },
    ] });
    // The Officer's "deal 2 damage to a base" — aim it at the opponent.
    await g.chooseBaseAsync(1, 2);
    return g;
  }

  /** Thrawn offers still outstanding, answering Yes to each. */
  async function acceptAllThrawnOffers(g: GameTestAdapter) {
    const offered: string[] = [];
    for (let i = 0; i < 6; i++) {
      const needed = g.lastDispatchResponse?.resolutionNeeded as { type: string; helperText?: string; options?: string[] } | undefined;
      if (!needed) break;
      if (needed.type === "Option" && needed.options?.includes("Yes")) {
        offered.push(needed.helperText ?? "");
        await g.chooseYesAsync(1);
      } else if (needed.type === "Option") {
        await g.chooseOptionAsync(1, needed.options![0]);
      } else if (needed.type === "Target") {
        await g.chooseBaseAsync(1, 2);
      } else break;
    }
    return offered;
  }

  it("leader side: once exhausted for the Officer, the Platform's offer is withdrawn", async () => {
    const g = await runNested(false);
    const offered = await acceptAllThrawnOffers(g);

    expect(offered).toHaveLength(1);
    expect(offered[0]).toContain("OOM-Series Officer");
    expect(g.state.player1.leader.ready).toBe(false);
    expect(g.lastDispatchResponse?.resolutionNeeded).toBeFalsy();
  });

  it("deployed side: the once-each-round allowance spent on the Officer is not spent again", async () => {
    const g = await runNested(true);
    const offered = await acceptAllThrawnOffers(g);

    expect(offered).toHaveLength(1);
    expect(g.lastDispatchResponse?.resolutionNeeded).toBeFalsy();
  });
});
