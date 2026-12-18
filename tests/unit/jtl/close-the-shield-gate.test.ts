import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";

// JTL_074 Close the Shield Gate (Event, cost 1, Vigilance)
//   "Choose a base. The next time damage would be dealt to it this phase, prevent that damage."

const GATE = Cards.events.jtl.closeTheShieldGate;
const MARINE = Cards.units.sor.battlefieldMarine;   // 3 power

describe("JTL_074 Close the Shield Gate", () => {
  it("prevents the NEXT damage to the chosen base — then the base is exposed again", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, GATE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.fromPlayIds).toEqual(expect.arrayContaining(["player1.base", "player2.base"]));
    await pick(g, 1, "player2.base");

    await g.dispatchAsync(2, "pass-action", {}); // P1 cannot act twice in a row
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(0); // prevented

    await g.dispatchAsync(2, "pass-action", {});
    await g.attackWithGroundUnitAsync(1, 1);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(3); // one-shot: the second hit lands
  });

  it("only the chosen base is protected", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, GATE).WithGroundUnitForPlayer(1, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, "player1.base"); // protect MY base
    await g.dispatchAsync(2, "pass-action", {});
    await g.attackWithGroundUnitAsync(1, 0);
    await g.chooseBaseAsync(1, 2);

    expect(g.state.player2.base.damage).toBe(3);
  });

  it("non-combat damage is the next damage too (indirect/ability damage)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, GATE).WithCardInHandForPlayer(1, Cards.events.jtl.torpedoBarrage).Build());

    await g.playCardFromHandAsync(1, 0);
    await pick(g, 1, "player2.base");
    await g.playCardFromHandAsync(1, 0); // Torpedo Barrage: 5 indirect, P2 has no units → all to the base
    await g.chooseOptionAsync(1, "Opponent");

    expect(g.state.player2.base.damage).toBe(0);
  });
});
