import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";

const MARINE = Cards.units.sor.battlefieldMarine;
const CSF = Cards.units.sor.consularSecurityForce;
const C = Cards.units.ash.onyxCinder;
import { HasHidden } from "@/server/engine/card-db/keyword-dictionaries.ts/hidden";

describe("ASH_177 Onyx Cinder", () => {
  it("gives other friendly units Hidden, not enemies", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE).WithSpaceUnitForPlayer(1, C).WithGroundUnitForPlayer(2, CSF));
    expect(HasHidden(MARINE, g.state.player1.groundArena[0].playId, 1)).toBe(true);
    expect(HasHidden(CSF, g.state.player2.groundArena[0].playId, 2)).toBe(false);
  });

  it("grants nothing when it is not in play", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, MARINE));
    expect(HasHidden(MARINE, g.state.player1.groundArena[0].playId, 1)).toBe(false);
  });
});
