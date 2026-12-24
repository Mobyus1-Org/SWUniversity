import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick, yes, no, prompt, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const BIG = Cards.units.sor.consularSecurityForce; // 3/7, cost 4

describe("SEC_076 Charged with Murder", () => {
  const DISCLOSE = Cards.units.sor.consularSecurityForce; // Vigilance
  const build = (hand: string[]) => {
    let b = board().WithGroundUnitForPlayer(2, BIG, true, 1).WithGroundUnitForPlayer(2, MARINE)
      .WithCardInHandForPlayer(1, Cards.events.sec.chargedWithMurder);
    for (const c of hand) b = b.WithCardInHandForPlayer(1, c);
    return load(b);
  };
  it("discloses Vigilance Vigilance to defeat a damaged non-leader unit", async () => {
    const g = build([DISCLOSE, DISCLOSE]);
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await g.chooseCardFromHandAsync(1, 0);
    await g.chooseCardFromHandAsync(1, 1);
    expect(prompt(g)?.fromPlayIds).toEqual([g.state.player2.groundArena[0].playId]);
    await pick(g, 1, g.state.player2.groundArena[0].playId);
    expect(ids(g.state.player2.groundArena)).toEqual([MARINE]);
  });
  it("may decline", async () => {
    const g = build([DISCLOSE, DISCLOSE]);
    await g.playCardFromHandAsync(1, 0);
    await no(g, 1);
    expect(g.state.player2.groundArena).toHaveLength(2);
  });
  it("offers nothing with only one Vigilance icon", async () => {
    const g = build([DISCLOSE]);
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
});
