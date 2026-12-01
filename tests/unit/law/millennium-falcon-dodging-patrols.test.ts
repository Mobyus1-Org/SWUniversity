import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, attackBase, prompt, power, MARINE, XWING } = F;

// LAW_068 Millennium Falcon — Dodging Patrols: 2/5 Space, cost 3. "On Attack: You may give a space unit
// –2/–0 for this phase. You may give a ground unit +2/+0 for this phase."
const FALCON = Cards.units.law.millenniumFalconDodgingPatrols;

function game() {
  return load(board().WithSpaceUnitForPlayer(1, FALCON).WithSpaceUnitForPlayer(2, XWING).WithGroundUnitForPlayer(1, MARINE).Build());
}

describe("LAW_068 Millennium Falcon (Dodging Patrols)", () => {
  it("gives a space unit –2/–0 and a ground unit +2/+0 for the phase", async () => {
    const g = game();
    await attackBase(g, 0, "space");
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.spaceArena[0].playId]);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(power(g.state.player2.spaceArena[0])).toBe(0);
    expect(power(g.state.player1.groundArena[0])).toBe(5);
  });

  it("the two halves are independent: declining the space half still offers the ground half", async () => {
    const g = game();
    await attackBase(g, 0, "space");
    await g.chooseNoAsync(1);
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(power(g.state.player2.spaceArena[0])).toBe(2);
    expect(power(g.state.player1.groundArena[0])).toBe(5);
  });

  it("declining the ground half after taking the space half", async () => {
    const g = game();
    await attackBase(g, 0, "space");
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.spaceArena[0].playId]);
    await g.chooseNoAsync(1);
    expect(power(g.state.player1.groundArena[0])).toBe(3);
    expect(prompt(g)).toBeNull();
  });

  it("the space half may hit a FRIENDLY space unit, including the Falcon itself", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, FALCON).Build());
    await attackBase(g, 0, "space");
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player1.spaceArena[0].playId]);
    expect(power(g.state.player1.spaceArena[0])).toBe(0);
  });

  it("with no ground unit in play only the space offer is made", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, FALCON).WithSpaceUnitForPlayer(2, XWING).Build());
    await attackBase(g, 0, "space");
    await g.chooseYesAsync(1);
    await F.pick(g, [g.state.player2.spaceArena[0].playId]);
    expect(prompt(g)).toBeNull();
  });
});
