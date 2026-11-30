import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";
import * as F from "../shd/scan-fixtures";
const { board, load } = F;
const EXOGORTH = Cards.units.hmw.awakenedExogorth;
const VICTOR = Cards.units.hmw.victorSquadron; // 5/5 Space, nothing that affects combat

// HMW_233 Awakened Exogorth — Cunning, cost 7, 7/7 Space Creature.
//   "Hidden / While this unit is attacking, the defending unit gets –3/–0."
describe("HMW_233 Awakened Exogorth", () => {
  it("has Hidden", () => {
    const g = load(board().WithSpaceUnitForPlayer(1, EXOGORTH).Build());
    expect(HasHidden(EXOGORTH, g.state.player1.spaceArena[0].playId, 1)).toBe(true);
  });

  it("the defender's counter-damage is reduced by 3 (5 power → 2)", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, EXOGORTH).WithSpaceUnitForPlayer(2, VICTOR).Build());
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    expect(g.state.player1.spaceArena[0].damage).toBe(2);
    expect(g.state.player2.spaceArena).toHaveLength(0); // 7 damage defeats the 5/5
  });

  it("the –3/–0 ends with the attack: the defender is back to full power afterwards", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, EXOGORTH).WithSpaceUnitForPlayer(2, VICTOR, true, 0).WithSpaceUnitForPlayer(2, VICTOR).Build());
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    const survivor = g.state.player2.spaceArena[0];
    expect(F.power(survivor)).toBe(5);
  });

  it("attacking a base is unaffected (nothing to debuff)", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, EXOGORTH).Build());
    await F.attackBase(g, 0, "space");
    expect(g.state.player2.base.damage - 10).toBe(7);
  });

  it("a defending Exogorth gets no debuff on its attacker (control)", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, VICTOR).WithSpaceUnitForPlayer(2, EXOGORTH).Build());
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    expect(g.state.player1.spaceArena).toHaveLength(0); // 7 counter vs 5 HP: no reduction
  });
});
