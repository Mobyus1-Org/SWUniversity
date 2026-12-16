import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
const { board, load, MARINE, CSF } = F;
const HELLO = Cards.events.ic27.helloThere;

// IC27_044 Hello There (reprint of TWI_052): "Choose a unit that entered play this phase. It gets –4/–4
// for this phase."
describe("IC27_044 Hello There", () => {
  it("offers only units that entered play this phase (either player's) and shrinks the pick", async () => {
    // CSF (3/7) was already in play; the marines are played this phase by each player.
    const g = load(board().FillResourcesForPlayer(2, MARINE, 14).WithActivePlayer(2)
      .WithGroundUnitForPlayer(2, CSF)
      .WithCardInHandForPlayer(2, MARINE)
      .WithCardInHandForPlayer(1, HELLO)
      .WithGroundUnitForPlayer(1, CSF)
      .Build());
    await g.playCardFromHandAsync(2, 0);
    await g.playCardFromHandAsync(1, 0);
    const res = F.prompt(g);
    const enemyMarine = g.state.player2.groundArena.find(u => u.cardId === MARINE)!.playId;
    expect(res?.type === "Target" ? [...(res.fromPlayIds ?? [])] : []).toEqual([enemyMarine]);
    await F.pick(g, [enemyMarine]);
    expect(g.state.player2.groundArena.map(u => u.cardId)).toEqual([CSF]); // 3/3 −4/−4 → defeated
  });

  it("is −4/−4 (power and HP), not a flat kill: a 3/7 that entered this phase survives at −1/3", async () => {
    const g = load(board().FillResourcesForPlayer(2, MARINE, 14).WithCardInHandForPlayer(2, CSF).WithCardInHandForPlayer(1, HELLO).WithActivePlayer(2).Build());
    await g.playCardFromHandAsync(2, 0);
    await g.playCardFromHandAsync(1, 0);
    const csf = g.state.player2.groundArena[0];
    await F.pick(g, [csf.playId]);
    expect(g.state.player2.groundArena).toHaveLength(1);
    expect(F.hp(g.state.player2.groundArena[0])).toBe(3);
    expect(F.power(g.state.player2.groundArena[0])).toBe(0); // floored
  });

  it("control: a unit that did NOT enter play this phase is never offered; with none, nothing happens", async () => {
    const g = load(board().WithGroundUnitForPlayer(2, MARINE).WithCardInHandForPlayer(1, HELLO).Build());
    await F.playFromHand(g);
    expect(F.prompt(g)).toBeNull();
    expect(g.state.player2.groundArena).toHaveLength(1);
    expect(F.hp(g.state.player2.groundArena[0])).toBe(3);
  });
});
