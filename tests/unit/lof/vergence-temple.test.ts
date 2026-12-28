import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.bases.lof.vergenceTemple;

describe("LOF_019 Vergence Temple", () => {
  it("creates the Force at regroup if you have a unit with 4+ remaining HP", async () => {
    const g = F.load(F.board().MyBase(C).WithGroundUnitForPlayer(1, CSF));
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.state.player1.supplemental.forceToken).toBe(true);
  });

  it("does not otherwise", async () => {
    const g = F.load(F.board().MyBase(C).WithGroundUnitForPlayer(1, MARINE));
    await g.dispatchAsync(1, "pass-action", {});
    await g.dispatchAsync(2, "pass-action", {});
    expect(g.state.player1.supplemental.forceToken).toBeFalsy();
  });
});
