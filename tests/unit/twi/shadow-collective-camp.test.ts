import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import { board, load, ids } from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine; // 3/3 cost 2, Command Heroism

describe("TWI_025 Shadow Collective Camp", () => {
  it("draws when you deploy your leader", async () => {
    const g = load(board().MyBase(Cards.bases.twi.shadowCollectiveCamp).WithCardInDeckForPlayer(1, MARINE));
    await g.deployLeaderAsync(1);
    expect(ids(g.state.player1.hand)).toEqual([MARINE]);
  });
});
