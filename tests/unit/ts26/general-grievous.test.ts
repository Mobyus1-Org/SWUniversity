import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../priority-fixtures";
import { Unit } from "@/server/engine/unit";

const C = Cards.units.ts26.generalGrievous;
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";

describe("TS26_50 General Grievous", () => {
  it("gets +1/+1 per resource and Sentinel only while undamaged", () => {
    const g = F.load(F.board().WithGroundUnitForPlayer(1, C).WithGroundUnitForPlayer(1, C, true, 2));
    const [fresh, hurt] = g.state.player1.groundArena;
    expect(F.power(fresh)).toBe(14);
    expect(Unit.FromInterface(fresh).TotalHP()).toBe(14);
    expect(HasSentinel(C, fresh.playId, 1)).toBe(true);
    expect(HasSentinel(C, hurt.playId, 1)).toBe(false);
  });
});
