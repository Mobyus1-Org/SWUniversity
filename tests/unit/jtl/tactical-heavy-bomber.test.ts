import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const BOMBER = Cards.units.jtl.tacticalHeavyBomber;

// JTL_152 Tactical Heavy Bomber: cost 5, 3/5 Space. "On Attack: Deal indirect damage equal to this
// unit's power to the defending player. If a base is damaged this way, draw a card."
const game = (extra: (b: ReturnType<typeof board>) => ReturnType<typeof board> = b => b) =>
  load(extra(board().WithSpaceUnitForPlayer(1, BOMBER).WithCardInDeckForPlayer(1, MARINE)).Build());
const hand = (g: ReturnType<typeof load>) => g.state.player1.hand.length;

describe("JTL_152 Tactical Heavy Bomber", () => {
  it("deals indirect damage equal to ITS POWER (3), assigned by the defender", async () => {
    const g = game(b => b.WithGroundUnitForPlayer(2, CSF));
    await F.attackBase(g, 0, "space");
    await g.dispatchAsync(2, "choose-target", {
      spreadDamageAssignments: [{ playId: g.state.player2.groundArena[0].playId, damage: 3 }],
    });
    expect(g.state.player2.groundArena[0].damage).toBe(3);
    // The attack itself still hits the base for 3 as well.
    expect(g.state.player2.base.damage).toBe(13);
  });

  it("reads LIVE power: a +2/+0 buff makes it 5", async () => {
    const g = game(b => b.WithGroundUnitForPlayer(2, CSF));
    g.state.currentEffects.push({ cardId: "SOR_124", duration: "Phase", affectedPlayer: 1, targetPlayId: g.state.player1.spaceArena[0].playId });
    await F.attackBase(g, 0, "space");
    await g.dispatchAsync(2, "choose-target", {
      spreadDamageAssignments: [{ playId: g.state.player2.groundArena[0].playId, damage: 5 }],
    });
    expect(g.state.player2.groundArena[0].damage).toBe(5);
  });

  it("if any of it lands on a BASE, draw a card", async () => {
    const g = game(b => b.WithGroundUnitForPlayer(2, CSF));
    const before = hand(g);
    await F.attackBase(g, 0, "space");
    await g.dispatchAsync(2, "choose-target", {
      spreadDamageAssignments: [
        { playId: "player2.base", damage: 1 },
        { playId: g.state.player2.groundArena[0].playId, damage: 2 },
      ],
    });
    expect(hand(g)).toBe(before + 1);
  });

  it("control: all of it on units — no card is drawn", async () => {
    const g = game(b => b.WithGroundUnitForPlayer(2, CSF));
    const before = hand(g);
    await F.attackBase(g, 0, "space");
    await g.dispatchAsync(2, "choose-target", {
      spreadDamageAssignments: [{ playId: g.state.player2.groundArena[0].playId, damage: 3 }],
    });
    expect(hand(g)).toBe(before);
  });

  it("a defender with no units: it all hits the base and a card is drawn, with no prompt", async () => {
    const g = game();
    const before = hand(g);
    await F.attackBase(g, 0, "space");
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.base.damage).toBe(16); // 3 indirect + 3 attack
    expect(hand(g)).toBe(before + 1);
  });

  it("attacking a UNIT: the defending player is that unit's controller", async () => {
    const g = load(board().WithSpaceUnitForPlayer(1, BOMBER).WithSpaceUnitForPlayer(2, F.XWING).WithGroundUnitForPlayer(2, MARINE).Build());
    await F.attackUnit(g, 0, g.state.player2.spaceArena[0].playId, "space");
    expect((F.prompt(g) as { type: string } | null)?.type).toBeTruthy();
  });
});
