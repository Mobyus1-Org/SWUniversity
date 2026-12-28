import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.twi.magnaguardWingLeader;

describe("TWI_082 MagnaGuard Wing Leader", () => {
  it("attacks with a Droid unit, then another, once each round", async () => {
    const g = F.load(F.board().WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(1, Cards.units.sec.imperialDarkTrooper).WithGroundUnitForPlayer(1, Cards.units.sec.imperialDarkTrooper));
    const [a, b] = g.state.player1.groundArena;
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.spaceArena[0].playId });
    await F.pick(g, 1, a.playId);
    await g.chooseBaseAsync(1, 2);
    await F.pick(g, 1, b.playId);
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(6);
    await g.dispatchAsync(2, "pass-action", {});
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.spaceArena[0].playId });
    expect(g.lastDispatchResponse?.invalidAction).toBeTruthy();
  });
});
