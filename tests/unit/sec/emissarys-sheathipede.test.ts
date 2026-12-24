import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, attack } from "../priority-fixtures";


describe("SEC_215 Emissary's Sheathipede", () => {
  it("readies an opponent's resource when defeated", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, Cards.units.sec.emissarysSheathipede, true, 3).WithSpaceUnitForPlayer(2, Cards.units.sec.fulminatrix));
    g.state.player2.resources[0].ready = false;
    await attack(g, 1, g.state.player1.spaceArena[0].playId, g.state.player2.spaceArena[0].playId);
    expect(g.state.player2.resources.every(r => r.ready)).toBe(true);
  });
});
