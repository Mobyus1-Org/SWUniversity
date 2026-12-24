import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power, pick, yes, no, setForce, prompt } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2

describe("LOF_173 Unleash Rage", () => {
  const build = () => load(board().WithGroundUnitForPlayer(1, MARINE).WithCardInHandForPlayer(1, Cards.events.lof.unleashRage));
  it("uses the Force to give a friendly unit +3/+0", async () => {
    const g = build(); setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await yes(g, 1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(power(g.state.player1.groundArena[0])).toBe(6);
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
  it("may keep the Force", async () => {
    const g = build(); setForce(g, 1);
    await g.playCardFromHandAsync(1, 0);
    await no(g, 1);
    expect(power(g.state.player1.groundArena[0])).toBe(3);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
  it("does nothing without the Force", async () => {
    const g = build();
    await g.playCardFromHandAsync(1, 0);
    expect(prompt(g)).toBeFalsy();
  });
});
