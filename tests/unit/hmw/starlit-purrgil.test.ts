import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, prompt, pick } from "../priority-fixtures";
import { RestoreAmount } from "@/server/engine/card-db/keyword-dictionaries.ts/restore";

// HMW_092 Starlit Purrgil (Unit, cost 6, 4/5 Space)
//   "Restore 2. When Played: You may exhaust a unit."

const PURRGIL = Cards.units.hmw.starlitPurrgil;
const MARINE = Cards.units.sor.battlefieldMarine;

describe("HMW_092 Starlit Purrgil", () => {
  it("has Restore 2", () => {
    expect(RestoreAmount(PURRGIL)).toBe(2);
  });

  it("When Played: may exhaust any unit (accept)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, PURRGIL).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option");
    await g.chooseYesAsync(1);
    expect(prompt(g)?.type).toBe("Target");
    await pick(g, 1, g.state.player2.groundArena[0].playId);

    expect(g.state.player2.groundArena[0].ready).toBe(false);
  });

  it("declining exhausts nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, PURRGIL).WithGroundUnitForPlayer(2, MARINE).Build());

    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)?.type).toBe("Option"); // the offer really was pending
    await g.chooseNoAsync(1);

    expect(g.state.player2.groundArena[0].ready).toBe(true);
    expect(prompt(g)).toBeUndefined();
  });
});
