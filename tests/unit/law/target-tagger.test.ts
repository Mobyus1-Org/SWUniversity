import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";

// LAW_157 Target Tagger (Unit, cost 3, 3/3 Ground, Command, Bounty Hunter)
//   "When Played: You may attack with a unit. If it's a Bounty Hunter, it gets +2/+0 for this attack."

const TAGGER = Cards.units.law.targetTagger;            // Bounty Hunter — can attack? it is exhausted on entry
const HUNTER = Cards.units.law.profiteeringHunter;      // 1/3, Bounty Hunter
const MARINE = Cards.units.sor.battlefieldMarine;       // 3/3, not a Bounty Hunter

async function attackBase(g: GameTestAdapter, who: string) {
  await g.playCardFromHandAsync(1, 0);
  expect(prompt(g)?.type).toBe("Option");
  await g.chooseYesAsync(1);
  await pick(g, 1, g.state.player1.groundArena.find(u => u.cardId === who)!.playId);
  await g.chooseBaseAsync(1, 2);
}

describe("LAW_157 Target Tagger", () => {
  it("a Bounty Hunter that attacks gets +2/+0 for that attack", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TAGGER).WithGroundUnitForPlayer(1, HUNTER).Build());

    await attackBase(g, HUNTER);

    expect(g.state.player2.base.damage).toBe(3); // 1 + 2
  });

  it("a unit that is not a Bounty Hunter attacks with no bonus", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TAGGER).WithGroundUnitForPlayer(1, MARINE).Build());

    await attackBase(g, MARINE);

    expect(g.state.player2.base.damage).toBe(3);
  });

  it("the bonus is for THIS attack only", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TAGGER).WithGroundUnitForPlayer(1, HUNTER).Build());

    await attackBase(g, HUNTER);
    const hunter = g.state.player1.groundArena.find(u => u.cardId === HUNTER)!;
    const { Unit } = await import("@/server/engine/unit");

    expect(Unit.FromInterface(hunter).CurrentPower()).toBe(1);
  });

  it("declining attacks with nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TAGGER).WithGroundUnitForPlayer(1, HUNTER).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player2.base.damage).toBe(0);
    expect(g.state.player1.groundArena.find(u => u.cardId === HUNTER)!.ready).toBe(true);
  });

  it("with no ready unit able to attack there is no offer", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, TAGGER).WithGroundUnitForPlayer(1, HUNTER, false).Build());

    await g.playCardFromHandAsync(1, 0);

    expect(prompt(g)).toBeUndefined();
  });
});
