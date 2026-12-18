import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board } from "../priority-fixtures";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";

// HMW_162 Teebo — Striped Hunter (Unit, cost 1, 3/1 Ground, unique, Ewok)
//   "Hidden. Other friendly Ewok units gain Hidden."

const TEEBO = Cards.units.hmw.teeboStripedHunter;
const EWOK = Cards.units.hmw.lifetreeCaravan; // 2/1 Ewok, no ongoing text
const MARINE = Cards.units.sor.battlefieldMarine;

const hiddenOf = (g: GameTestAdapter, player: 1 | 2, cardId: string) => {
  const u = (player === 1 ? g.state.player1 : g.state.player2).groundArena.find(x => x.cardId === cardId)!;
  return HasHidden(u.cardId, u.playId, player);
};

describe("HMW_162 Teebo — Striped Hunter", () => {
  it("has Hidden himself", () => {
    expect(HasHidden(TEEBO)).toBe(true);
  });

  it("other friendly Ewok units gain Hidden while he is in play", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, TEEBO).WithGroundUnitForPlayer(1, EWOK).Build());

    expect(hiddenOf(g, 1, EWOK)).toBe(true);
  });

  it("control: the same Ewok has no Hidden without Teebo", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, EWOK).Build());

    expect(hiddenOf(g, 1, EWOK)).toBe(false);
  });

  it("non-Ewoks and ENEMY Ewoks do not gain it", () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithGroundUnitForPlayer(1, TEEBO).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(2, EWOK).Build());

    expect(hiddenOf(g, 1, MARINE)).toBe(false);
    expect(hiddenOf(g, 2, EWOK)).toBe(false);
  });
});
