import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack, pick, yes, prompt, decline } from "../priority-fixtures";

const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_144 Jedi Starfighter", () => {
  it("may deal 1 damage to a space unit on attack", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.jediStarfighter).WithSpaceUnitForPlayer(2, Cards.units.lof.scimitar)
      .WithGroundUnitForPlayer(2, BIG));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await yes(g, 1);
    expect(prompt(g)?.fromPlayIds).not.toContain(g.state.player2.groundArena[0].playId);
    await pick(g, 1, g.state.player2.spaceArena[0].playId);
    expect(g.state.player2.spaceArena[0].damage).toBe(1);
    expect(g.state.player2.base.damage).toBe(1);
  });
  it("may decline, and nothing happens", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, "LOF_144").WithSpaceUnitForPlayer(2, "LOF_233"));
    await attack(g, 1, g.state.player1.spaceArena[0].playId, "base");
    await decline(g);
    expect(g.state.player2.spaceArena.map(u => u.damage)).toEqual(g.state.player2.spaceArena.map(() => 0));
    expect(g.state.player2.base.damage).toBe(1);
  });
});
