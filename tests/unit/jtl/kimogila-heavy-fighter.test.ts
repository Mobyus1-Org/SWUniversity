import { describe, it, expect } from "vitest";
import { GameTestAdapter } from "../game-test-adapter";
import { Cards } from "../../card-helpers";
import { board, assignIndirect } from "../priority-fixtures";

// JTL_222 Kimogila Heavy Fighter (Unit, cost 4, 3/4 Space, Cunning)
//   "When Played: Deal 3 indirect damage to a player. Exhaust each unit damaged this way."

const KIMOGILA = Cards.units.jtl.kimogilaHeavyFighter;
const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;

async function play(g: GameTestAdapter) {
  await g.playCardFromHandAsync(1, 0);
  await g.chooseOptionAsync(1, "Opponent");
}
const setup = () => board().WithCardInHandForPlayer(1, KIMOGILA).WithGroundUnitForPlayer(2, CSF).WithGroundUnitForPlayer(2, MARINE);

describe("JTL_222 Kimogila Heavy Fighter", () => {
  it("exhausts every unit that was damaged, and only those", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());
    const [csf, marine] = g.state.player2.groundArena.map(u => u.playId);

    await play(g);
    await assignIndirect(g, 2, [csf, 2], ["player2.base", 1]);

    expect(g.state.player2.groundArena.find(u => u.playId === csf)!.ready).toBe(false);
    expect(g.state.player2.groundArena.find(u => u.playId === marine)!.ready).toBe(true);
    expect(g.state.player2.base.damage).toBe(1);
  });

  it("damage assigned entirely to the base exhausts nothing", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());

    await play(g);
    await assignIndirect(g, 2, ["player2.base", 3]);

    expect(g.state.player2.groundArena.every(u => u.ready)).toBe(true);
  });

  it("two damaged units are both exhausted", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(setup().Build());
    const [csf, marine] = g.state.player2.groundArena.map(u => u.playId);

    await play(g);
    await assignIndirect(g, 2, [csf, 1], [marine, 2]);

    expect(g.state.player2.groundArena.every(u => !u.ready)).toBe(true);
  });

  it("a unit with no units to hit just takes it on the base (nothing to exhaust)", async () => {
    const g = new GameTestAdapter();
    g.loadNewState(board().WithCardInHandForPlayer(1, KIMOGILA).Build());

    await play(g);

    expect(g.state.player2.base.damage).toBe(3);
  });
});
