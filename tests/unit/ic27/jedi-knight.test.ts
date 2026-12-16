import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const JEDI = Cards.units.ic27.jediKnight;

// IC27_118 Jedi Knight (reprint of LOF_145) — 3/3 Ground: "When Played: If you have the initiative,
// deal 2 damage to an enemy ground unit."
describe("IC27_118 Jedi Knight", () => {
  it("with the initiative, deals 2 damage to the chosen enemy ground unit", async () => {
    const g = load(board().WithInitiativePlayerBeing(1).WithCardInHandForPlayer(1, JEDI)
      .WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, CSF).Build());
    await F.playFromHand(g);
    const targets = F.prompt(g);
    expect(targets?.type === "Target" ? targets.fromPlayIds : []).toHaveLength(2);
    await F.pick(g, [g.state.player2.groundArena[1].playId]);
    expect(g.state.player2.groundArena[1].damage).toBe(2);
    expect(g.state.player2.groundArena[0].damage).toBe(0); // control: the other enemy
  });

  it("without the initiative, nothing happens (no prompt, no damage)", async () => {
    const g = load(board().WithInitiativePlayerBeing(2).WithCardInHandForPlayer(1, JEDI)
      .WithGroundUnitForPlayer(2, CSF).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("only enemy ground units are offered — never its own side or a space unit", async () => {
    const g = load(board().WithInitiativePlayerBeing(1).WithCardInHandForPlayer(1, JEDI)
      .WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(2, F.XWING).WithGroundUnitForPlayer(2, CSF).Build());
    await F.playFromHand(g);
    const res = F.prompt(g);
    expect(res?.type === "Target" ? res.fromPlayIds : []).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("with no enemy ground unit there is no prompt", async () => {
    const g = load(board().WithInitiativePlayerBeing(1).WithCardInHandForPlayer(1, JEDI)
      .WithSpaceUnitForPlayer(2, F.XWING).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.spaceArena[0].damage).toBe(0);
  });

  it("2 damage can defeat a weakened enemy ground unit", async () => {
    const g = load(board().WithInitiativePlayerBeing(1).WithCardInHandForPlayer(1, JEDI)
      .WithGroundUnitForPlayer(2, F.GUNGAN).Build());
    await F.playFromHand(g);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena).toHaveLength(0); // 2/2 takes 2
  });
});
