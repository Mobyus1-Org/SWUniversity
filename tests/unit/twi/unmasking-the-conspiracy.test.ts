import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism
const BIG = Cards.units.sor.consularSecurityForce; // 3/7 cost 4, Vigilance Heroism

describe("TWI_223 Unmasking the Conspiracy", () => {
  it("discards from your hand to look and discard from theirs", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.events.twi.unmaskingTheConspiracy).WithCardInHandForPlayer(1, MARINE).WithCardInHandForPlayer(2, BIG));
    await g.playCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 0);
    await g.dispatchAsync(1, "choose-target", { targetIndices: [0] });
    expect(g.state.player1.hand).toHaveLength(0);
    expect(g.state.player2.hand).toHaveLength(0);
  });
});
