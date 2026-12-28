import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.hmw.thermScissorpunch;

describe("HMW_223 Therm Scissorpunch", () => {
  it("shrinks for each expensive card revealed at the start of the action phase", async () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, CSF).WithCardInDeckForPlayer(1, CSF)
      .WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE).WithCardInDeckForPlayer(2, MARINE));
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    await g.passResourceAsync(1);
    await g.passResourceAsync(2);
    expect(F.power(g.state.player1.groundArena[0])).toBe(3);
  });
});
