import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const BB8 = Cards.units.ic27.bb8FrazzledFriend;

// IC27_031 BB-8 — Frazzled Friend: 0/4 Ground. "On Attack: Heal 1 damage from a friendly unit. If
// you do, deal 1 damage to an enemy unit." Mandatory; the second half needs the first to heal.
const game = (damaged = true) => load(board().WithGroundUnitForPlayer(1, BB8).WithGroundUnitForPlayer(1, MARINE, true, damaged ? 2 : 0)
  .WithGroundUnitForPlayer(2, CSF).Build());
type P = { fromPlayIds: string[] };

describe("IC27_031 BB-8", () => {
  it("heals 1 from a friendly unit, then 1 damage to an enemy unit", async () => {
    const g = game();
    await F.attackBase(g, 0);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(g.state.player1.groundArena[1].damage).toBe(1);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });

  it("only DAMAGED friendly units can be healed", async () => {
    const g = game();
    await F.attackBase(g, 0);
    expect((F.prompt(g) as P).fromPlayIds).toEqual([g.state.player1.groundArena[1].playId]);
  });

  it("nothing to heal: no 'if you do', so no damage and no prompt", async () => {
    const g = game(false);
    await F.attackBase(g, 0);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("the second prompt is enemy units only", async () => {
    const g = game();
    await F.attackBase(g, 0);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect((F.prompt(g) as P).fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("BB-8 heals himself if he is the damaged one", async () => {
    const g = load(board().WithGroundUnitForPlayer(1, BB8, true, 2).WithGroundUnitForPlayer(2, CSF).Build());
    await F.attackBase(g, 0);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(1);
  });
});
