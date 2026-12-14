import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, MARINE } = F;
const DEVOTION = Cards.upgrades.ic27.disciplesDevotion;

const withUpgrade = (ready: boolean) =>
  load(board().WithGroundUnitForPlayer(1, MARINE, ready).WithUpgradesOnGroundUnitForPlayer(1, 0, [F.up(DEVOTION, 1)]).Build()).state.player1.groundArena[0];

// IC27_053 Disciples' Devotion (reprint of SEC_071): +1/+3; "While attached unit is exhausted, it gains Sentinel."
describe("IC27_053 Disciples' Devotion", () => {
  it("gives +1/+3", () => {
    const u = withUpgrade(true);
    expect(F.power(u)).toBe(4);
    expect(F.hp(u)).toBe(6);
  });

  it("grants Sentinel only while the attached unit is exhausted", () => {
    const exhausted = withUpgrade(false);
    expect(HasSentinel(exhausted.cardId, exhausted.playId, 1)).toBe(true);
    const ready = withUpgrade(true);
    expect(HasSentinel(ready.cardId, ready.playId, 1)).toBe(false);
  });
});
