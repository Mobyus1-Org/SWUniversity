import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, power, setForce } from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 Rebel Trooper, cost 2
const hp = (u: Parameters<typeof Unit.FromInterface>[0]) => Unit.FromInterface(u).TotalHP();

describe("LOF_098 Leia Organa", () => {
  const build = () => load(board().WithSpaceUnitForPlayer(1, Cards.units.lof.leiaOrgana, false)
    .WithGroundUnitForPlayer(1, MARINE).WithGroundUnitForPlayer(1, Cards.units.sor.wampa));
  it("uses the Force, even exhausted, to move to the ground and buff friendly Heroism units", async () => {
    const g = build(); setForce(g, 1);
    const leia = g.state.player1.spaceArena[0].playId;
    await g.dispatchAsync(1, "use-ability", { cardId: Cards.units.lof.leiaOrgana, playId: leia });
    expect(g.state.player1.spaceArena).toHaveLength(0);
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
    const [marine, wampa, moved] = g.state.player1.groundArena;
    expect(moved.playId).toBe(leia);
    expect([power(marine), hp(marine)]).toEqual([5, 5]);
    expect(power(moved)).toBe(7);
    expect(power(wampa)).toBe(4);
  });
  it("does not ready in the space arena at regroup", async () => {
    const g = build();
    for (const p of [1, 2] as const) for (let i = 0; i < 2; i++) (p === 1 ? g.state.player1 : g.state.player2).deck.push({ cardId: MARINE });
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    await g.passResourceAsync(1);
    await g.passResourceAsync(2);
    expect(g.state.gamePhase).toBe("ActionPhase");
    expect(g.state.player1.spaceArena[0].ready).toBe(false);
  });
});
