import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const C = Cards.units.sec.zitonMoj;

describe("SEC_168 Ziton Moj", () => {
  it("when you take the initiative, deals 2 damage to a base", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(1, "claim-initiative", {});
    await g.chooseBaseAsync(1, 2);
    expect(g.state.player2.base.damage).toBe(2);
  });

  it("nothing when the opponent takes it", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(2, "claim-initiative", {});
    expect(F.prompt(g)).toBeFalsy();
    expect(g.state.player2.base.damage).toBe(0);
  });
});
