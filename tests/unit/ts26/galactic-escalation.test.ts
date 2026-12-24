import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const CSF = Cards.units.sor.consularSecurityForce; // 3/7 Ground, cost 4, Vigilance
const RACER = Cards.units.sor.swoopRacer; // 4/3 Ground, cost 3, Cunning
const play = (g: ReturnType<typeof F.load>) => g.playCardFromHandAsync(1, 0);
const C = Cards.events.ts26.galacticEscalation;

describe("TS26_56 Galactic Escalation", () => {
  it("each player resources the top card of their deck", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C)
      .WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(2, RACER));
    await play(g);
    expect(g.state.player1.resources.at(-1)?.cardId).toBe(CSF);
    expect(g.state.player2.resources.at(-1)?.cardId).toBe(RACER);
    expect(g.state.player1.deck).toHaveLength(0);
    expect(g.state.player2.deck).toHaveLength(0);
  });
});
