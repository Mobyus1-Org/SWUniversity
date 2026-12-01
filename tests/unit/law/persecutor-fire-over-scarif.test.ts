import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, playFromHand, attackBase, prompt, MARINE, CSF, XWING } = F;

// LAW_178 Persecutor — Fire Over Scarif: 9/7 Space, cost 9. "When Played/On Attack: Choose an arena. You may
// deal 3 damage to each unit in that arena."
const PERSECUTOR = Cards.units.law.persecutorFireOverScarif;

describe("LAW_178 Persecutor (Fire Over Scarif)", () => {
  it("When Played: 3 damage to EACH unit in the chosen arena, friendly included", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PERSECUTOR).WithGroundUnitForPlayer(1, CSF).WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "Ground");
    expect(g.state.player1.groundArena[0].damage).toBe(3);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
    expect(g.state.player2.spaceArena[0].damage).toBe(0); // the other arena is untouched
  });

  it("the Space arena: hits the Persecutor itself too (it is a unit in that arena)", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PERSECUTOR).WithSpaceUnitForPlayer(2, XWING).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "Space");
    expect(g.state.player1.spaceArena[0].damage).toBe(3);
    expect(g.state.player2.spaceArena).toHaveLength(0); // a 2/2 X-Wing token is defeated
  });

  it("units that take lethal damage are defeated", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PERSECUTOR).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "Ground");
    expect(g.state.player2.groundArena).toHaveLength(0);
  });

  it("'you may': choosing neither arena deals nothing", async () => {
    const g = load(board().WithCardInHandForPlayer(1, PERSECUTOR).WithGroundUnitForPlayer(2, MARINE).Build());
    await playFromHand(g, 0);
    await g.chooseOptionAsync(1, "none");
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("On Attack offers the same choice", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, PERSECUTOR).WithGroundUnitForPlayer(2, MARINE).Build());
    await attackBase(g, 0, "space");
    await g.chooseOptionAsync(1, "Ground");
    expect(g.state.player2.groundArena).toHaveLength(0);
    expect(prompt(g)).toBeNull();
  });
});
