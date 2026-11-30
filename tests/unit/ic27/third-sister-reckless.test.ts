import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, CSF, MARINE, XWING } = F;
const SISTER = Cards.units.ic27.thirdSisterReckless;
type P = { fromPlayIds: string[] };

// IC27_102 Third Sister — Reckless: cost 3, 3/5 Ground, unique.
//   "On Attack: Deal 1 damage to a friendly ground unit and 1 damage to an enemy ground unit."
// Mandatory; the friendly half may be herself ("a friendly ground unit", not "another").
const setup = (b = board().WithGroundUnitForPlayer(1, SISTER).WithGroundUnitForPlayer(1, MARINE)
  .WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, XWING)) => load(b.Build());

describe("IC27_102 Third Sister", () => {
  it("first prompt: friendly GROUND units only, herself included", async () => {
    const g = setup();
    await F.attackBase(g, 0);
    expect([...(F.prompt(g) as P).fromPlayIds].sort()).toEqual(g.state.player1.groundArena.map(u => u.playId).sort());
  });

  it("then an ENEMY ground unit only (the X-Wing in space is not offered)", async () => {
    const g = setup();
    await F.attackBase(g, 0);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect((F.prompt(g) as P).fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
  });

  it("deals 1 damage to each chosen unit", async () => {
    const g = setup();
    await F.attackBase(g, 0);
    await F.pick(g, [g.state.player1.groundArena[1].playId]); // the Marine
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena[1].damage).toBe(1);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
    expect(g.state.player2.spaceArena[0].damage).toBe(0);
  });

  it("she may hit herself for the friendly half", async () => {
    const g = setup();
    await F.attackBase(g, 0);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(1);
  });

  it("with no enemy ground unit the friendly half still happens", async () => {
    const g = setup(board().WithGroundUnitForPlayer(1, SISTER).WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(2, XWING));
    await F.attackBase(g, 0);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    expect(g.state.player1.groundArena[1].damage).toBe(1);
    expect(F.prompt(g)).toBeNull();
  });

  it("with no friendly ground unit but herself, she is the only choice and the enemy half follows", async () => {
    const g = setup(board().WithGroundUnitForPlayer(1, SISTER).WithGroundUnitForPlayer(2, CSF));
    await F.attackBase(g, 0);
    if (F.prompt(g)) await F.pick(g, [g.state.player1.groundArena[0].playId]);
    if (F.prompt(g)) await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player1.groundArena[0].damage).toBe(1);
    expect(g.state.player2.groundArena[0].damage).toBe(1);
  });
});
