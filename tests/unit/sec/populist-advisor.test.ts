import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
import { board, load, attack } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("SEC_041 Populist Advisor", () => {
  it("gains Sentinel when an enemy deals combat damage to your base", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, Cards.units.sec.populistAdvisor).WithGroundUnitForPlayer(2, MARINE).WithActivePlayer(2));
    await attack(g, 2, g.state.player2.groundArena[0].playId, "base");
    const u = g.state.player1.groundArena[0];
    expect(HasSentinel(u.cardId, u.playId, 1)).toBe(true);
  });
});
