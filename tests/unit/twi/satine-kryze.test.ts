import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.twi.satineKryze;

describe("TWI_047 Satine Kryze", () => {
  it("gives every unit an Action that mills half its remaining HP", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, CSF)
      .WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE));
    await g.dispatchAsync(1, "use-ability", { cardId: C, playId: g.state.player1.groundArena[1].playId });
    expect(g.state.player2.discard).toHaveLength(4);
    expect(g.state.player1.groundArena[1].ready).toBe(false);
  });
});
