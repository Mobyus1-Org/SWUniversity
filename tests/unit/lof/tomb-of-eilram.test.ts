import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, pick } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("LOF_028 Tomb of Eilram", () => {
  it("exhausts a friendly unit to give you the Force, any number of times", async () => {
    const g = load(board().MyBase(Cards.bases.lof.tombOfEilram028).WithGroundUnitForPlayer(1, MARINE));
    await g.useBaseAbilityAsync(1);
    await pick(g, 1, g.state.player1.groundArena[0].playId);
    expect(g.state.player1.groundArena[0].ready).toBe(false);
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });
  it("needs a ready friendly unit", async () => {
    const g = load(board().MyBase(Cards.bases.lof.tombOfEilram028).WithGroundUnitForPlayer(1, MARINE, false));
    await g.useBaseAbilityAsync(1);
    expect(g.lastDispatchResponse?.invalidAction).toBe(true);
  });
});
