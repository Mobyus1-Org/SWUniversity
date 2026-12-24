import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power, pick, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("LOF_104 Luminous Beings", () => {
  const FORCE = Cards.units.lof.kiAdiMundi;
  it("bottoms up to 3 Force units and gives that many units +4/+4", async () => {
    const g = load(board().WithCardInDiscardForPlayer(1, FORCE).WithCardInDiscardForPlayer(1, FORCE).WithCardInDiscardForPlayer(1, MARINE).WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, BIG).WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.lof.luminousBeings));
    await g.playCardFromHandAsync(1, 0);
    const forceIds = g.state.player1.discard.filter(c => c.cardId === FORCE).map(c => c.playId);
    await pick(g, 1, ...forceIds);
    expect(ids(g.state.player1.deck)).toEqual([FORCE, FORCE]);
    const [a, b, c] = g.state.player1.groundArena;
    await pick(g, 1, a.playId, b.playId, c.playId);
    expect(power(g.state.player1.groundArena[2])).toBe(3); // only 2 units were allowed
    await pick(g, 1, a.playId, b.playId);
    expect(g.state.player1.groundArena.map(power)).toEqual([7, 7, 3]);
  });
});
