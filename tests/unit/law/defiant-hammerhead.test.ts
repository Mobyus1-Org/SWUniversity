import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load } = F;
const HAMMERHEAD = Cards.units.law.defiantHammerhead;
const TIE = Cards.units.sor.tieLnFighter; // 2/1 Space
const STAR = Cards.units.jtl.deathSpaceSkirmisher; // 3/3 Space

// LAW_062 Defiant Hammerhead (6/6 Space): "On Attack: If this unit is attacking a unit, you may give this
// unit +4/+0 for this attack. If you do, defeat this unit after completing this attack."
describe("LAW_062 Defiant Hammerhead", () => {
  it("accept: +4/+0 for the attack (10 damage), then it is defeated", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, HAMMERHEAD).WithSpaceUnitForPlayer(2, STAR).Build());
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    await g.chooseYesAsync(1);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(g.state.player1.spaceArena).toHaveLength(0); // sacrificed
  });

  // A 3/3 carrying four Experience tokens is 7/7: a plain 6-power hit leaves it alive, 10 does not.
  const tough = () => load(board().WithSpaceUnitForPlayer(1, HAMMERHEAD).WithSpaceUnitForPlayer(2, STAR)
    .WithUpgradesOnSpaceUnitForPlayer(2, 0, [F.up(F.XP, 2), F.up(F.XP, 2), F.up(F.XP, 2), F.up(F.XP, 2)]).Build());

  it("the +4/+0 is real: it defeats a 7-HP unit that a plain 6-power attack would not", async () => {
    const g = tough();
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    await g.chooseYesAsync(1);
    expect(g.state.player2.spaceArena).toHaveLength(0);
  });

  it("control: declining, the same 7-HP unit survives the 6-power attack", async () => {
    const g = tough();
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    await g.chooseNoAsync(1);
    expect(g.state.player2.spaceArena).toHaveLength(1);
  });

  it("decline: normal 6/6 attack, and the Hammerhead survives", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, HAMMERHEAD).WithSpaceUnitForPlayer(2, TIE).Build());
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    await g.chooseNoAsync(1);
    expect(g.state.player2.spaceArena).toHaveLength(0);
    expect(g.state.player1.spaceArena).toHaveLength(1);
    expect(F.power(g.state.player1.spaceArena[0])).toBe(6);
  });

  it("attacking a base: no offer", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, HAMMERHEAD).Build());
    await F.attackBase(g, 0, "space");
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player1.spaceArena).toHaveLength(1);
  });
});
