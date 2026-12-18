import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, power } from "../priority-fixtures";
import { UpgradeEligibleTargets } from "@/server/engine/card-db/upgrade-attach-restrictions";

// HMW_127 Chewbacca's Bowcaster — Handcrafted Tradition (Upgrade, cost 3, +3/+1, unique)
//   "Attach to a non-Vehicle unit. When Played: If attached unit is Chewbacca, resource the top
//    card of your deck. (It enters play exhausted.)"

const BOWCASTER = Cards.upgrades.hmw.chewbaccasBowcaster;
const CHEWIE = Cards.units.sor.chewbaccaLoyalCompanion;   // title "Chewbacca"
const MARINE = Cards.units.sor.battlefieldMarine;
const XWING = Cards.units.sor.allianceXWing;
const WAMPA = Cards.units.sor.wampa;

async function attachTo(g: GameTestAdapter, playId: string) {
  await g.playCardFromHandAsync(1, 0);
  await g.dispatchAsync(1, "choose-target", { targetPlayIds: [playId] });
}

describe("HMW_127 Chewbacca's Bowcaster", () => {
  it("attaches to non-Vehicle units only", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(1, XWING).Build());

    expect(UpgradeEligibleTargets(BOWCASTER, g.state, 1)).toEqual([g.state.player1.groundArena[0].playId]);
  });

  it("gives +3/+1", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOWCASTER).WithGroundUnitForPlayer(1, MARINE).Build());

    await attachTo(g, g.state.player1.groundArena[0].playId);

    expect(power(g.state.player1.groundArena[0])).toBe(6);
  });

  it("When Played on Chewbacca: resources the top card of your deck, exhausted", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, BOWCASTER).WithGroundUnitForPlayer(1, CHEWIE)
        .WithCardInDeckForPlayer(1, MARINE).WithCardInDeckForPlayer(1, WAMPA).Build(),
    );
    const before = g.state.player1.resources.length;

    await attachTo(g, g.state.player1.groundArena[0].playId);

    expect(g.state.player1.resources).toHaveLength(before + 1);
    const added = g.state.player1.resources[g.state.player1.resources.length - 1];
    expect(added.cardId).toBe(WAMPA);   // the top of the deck is the END of the array
    expect(added.ready).toBe(false);    // enters play exhausted
    expect(g.state.player1.deck.map(c => c.cardId)).toEqual([MARINE]);
  });

  it("control: on any other unit nothing is resourced", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(
      board().WithCardInHandForPlayer(1, BOWCASTER).WithGroundUnitForPlayer(1, MARINE).WithCardInDeckForPlayer(1, WAMPA).Build(),
    );
    const before = g.state.player1.resources.length;

    await attachTo(g, g.state.player1.groundArena[0].playId);

    expect(g.state.player1.resources).toHaveLength(before);
    expect(g.state.player1.deck).toHaveLength(1);
  });

  it("on Chewbacca with an empty deck there is nothing to resource", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, BOWCASTER).WithGroundUnitForPlayer(1, CHEWIE).Build());
    const before = g.state.player1.resources.length;

    await attachTo(g, g.state.player1.groundArena[0].playId);

    expect(g.state.player1.resources).toHaveLength(before);
  });
});
