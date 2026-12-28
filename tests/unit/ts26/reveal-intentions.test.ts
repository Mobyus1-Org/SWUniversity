import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.events.ts26.revealIntentions;

describe("TS26_80 Reveal Intentions", () => {
  it("each discards from the other's hand, then draws", async () => {
    const g = F.load(F.board().WithCardInHandForPlayer(1, C).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(2, CSF)
      .WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(2, MARINE));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(2, 0);
    expect(F.ids(g.state.player1.hand)).toEqual([CSF]);
    expect(F.ids(g.state.player2.hand)).toEqual([MARINE]);
  });
});
