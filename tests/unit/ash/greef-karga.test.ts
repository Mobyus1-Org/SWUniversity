import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const C = Cards.units.ash.greefKarga;

describe("ASH_119 Greef Karga", () => {
  it("creates a Mandalorian for 1 if your base was attacked this phase", async () => {
    const g = F.load(F.board().WithActivePlayer(2).WithGroundUnitForPlayer(2, MARINE).WithGroundUnitForPlayer(1, C));
    await F.attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.groundArena[0].playId });
    expect(g.state.player1.groundArena).toHaveLength(2);
    expect(g.state.player1.resources.filter(r => !r.ready)).toHaveLength(1);
  });

  it("does nothing when your base was not attacked", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.groundArena[0].playId });
    expect(g.state.player1.groundArena).toHaveLength(1);
  });
});
