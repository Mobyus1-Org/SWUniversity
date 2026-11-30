import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const VOLLEY = Cards.events.hmw.volleyFire;
const NOMADS = Cards.units.hmw.duneSeaNomads; // Raid 3
const ENRAGED = Cards.upgrades.hmw.enraged;   // grants Raid 2

// HMW_192 Volley Fire — Aggression, cost 1, Event. "A friendly unit deals damage equal to its Raid
// to an enemy unit." Darth Vader is Aggression, so the cost is exactly 1.
const game = (extra: (b: ReturnType<typeof board>) => ReturnType<typeof board> = b => b) =>
  load(extra(board(Cards.leaders.sor.darthVader)
    .WithGroundUnitForPlayer(1, NOMADS).WithGroundUnitForPlayer(1, MARINE)
    .WithGroundUnitForPlayer(2, CSF).WithSpaceUnitForPlayer(2, F.XWING)
    .WithCardInHandForPlayer(1, VOLLEY)).Build());

describe("HMW_192 Volley Fire", () => {
  it("the chosen friendly unit deals damage equal to its Raid", async () => {
    const g = game();
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(3);
  });

  it("every friendly unit is a legal first pick, and every enemy unit a legal second", async () => {
    const g = game();
    await F.playFromHand(g);
    const first = F.prompt(g) as { fromPlayIds: string[] };
    expect([...first.fromPlayIds].sort()).toEqual(g.state.player1.groundArena.map(u => u.playId).sort());
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    const second = F.prompt(g) as { fromPlayIds: string[] };
    expect(second.fromPlayIds).toHaveLength(2); // the ground CSF AND the space X-Wing
    expect(second.fromPlayIds).toContain(g.state.player2.spaceArena[0].playId);
  });

  it("damage is its POWER-independent Raid: a granted Raid counts (Enraged = 2)", async () => {
    const g = game(b => b.WithUpgradesOnGroundUnitForPlayer(1, 1, [F.up(ENRAGED, 1)]));
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[1].playId]);
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(2);
  });

  it("a unit with no Raid deals 0", async () => {
    const g = game();
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[1].playId]); // Marine
    await F.pick(g, [g.state.player2.groundArena[0].playId]);
    expect(g.state.player2.groundArena[0].damage).toBe(0);
  });

  it("enough Raid defeats the target", async () => {
    const g = game(b => b.WithGroundUnitForPlayer(2, MARINE));
    await F.playFromHand(g);
    await F.pick(g, [g.state.player1.groundArena[0].playId]);
    const marine = g.state.player2.groundArena[1];
    await F.pick(g, [marine.playId]);
    expect(g.state.player2.groundArena).toHaveLength(1); // 3 damage kills the 3/3
  });
});
