import { describe, it, expect } from "vitest";
import { Cards } from "../../card-helpers";
import * as F from "../shd/scan-fixtures";
import { HasSentinel } from "@/server/engine/card-db/keyword-dictionaries.ts/sentinel";
const { board, load, up, XP, SHIELD } = F;

// LAW_105 Cinta Kaz — Stone Cold and Fearless: 3/5 Ground, cost 3. "While this unit is upgraded, she gains Sentinel."
const CINTA = Cards.units.law.cintaKaz;
const sentinel = (g: ReturnType<typeof load>) => HasSentinel(CINTA, g.state.player1.groundArena[0].playId, 1);

describe("LAW_105 Cinta Kaz (Stone Cold and Fearless)", () => {
  it("no Sentinel while she has no upgrade", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CINTA).Build());
    expect(sentinel(g)).toBe(false);
  });

  it("gains Sentinel with an upgrade on her", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CINTA).Build());
    g.state.player1.groundArena[0].upgrades.push(up(Cards.upgrades.sor.resilient, 1));
    expect(sentinel(g)).toBe(true);
  });

  it("a token upgrade counts (Experience, Shield)", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CINTA).Build());
    g.state.player1.groundArena[0].upgrades.push(up(XP, 1));
    expect(sentinel(g)).toBe(true);
    g.state.player1.groundArena[0].upgrades = [up(SHIELD, 1)];
    expect(sentinel(g)).toBe(true);
  });

  it("loses Sentinel again when the upgrade comes off", () => {
    const g = load(board().WithGroundUnitForPlayer(1, CINTA).Build());
    g.state.player1.groundArena[0].upgrades.push(up(XP, 1));
    g.state.player1.groundArena[0].upgrades.length = 0;
    expect(sentinel(g)).toBe(false);
  });
});
