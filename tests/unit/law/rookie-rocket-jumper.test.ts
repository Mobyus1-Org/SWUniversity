import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, yes, no, upgradeIds } from "../priority-fixtures";

const SHIELD = Cards.upgrades.token.shield;

describe("LAW_227 Rookie Rocket-jumper", () => {
  it("may pay 1 for a Shield", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.law.rookieRocketJumper));
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    expect(upgradeIds(g.state.player1.groundArena[0])).toEqual([SHIELD]);
  });
  it("may skip", async () => {
    const g = load(board().WithCardInHandForPlayer(1, Cards.units.law.rookieRocketJumper));
    await g.playCardFromHandAsync(1, 0);
    await no(g, 1);
    expect(g.state.player1.groundArena[0].upgrades).toHaveLength(0);
  });
});
