import { describe, it, expect } from "vitest";
import * as F from "../priority-fixtures";
import { CardType, CardText, CardArena, CardTitle, GetAllCardIds } from "@/server/engine/card-db/generated";
import { CardKeywords } from "@/server/engine/card-db/keyword-dictionaries.ts/all-keywords";

// Keywords are registered by hand (keyword-dictionaries.ts/*), not read from card text, so a card can
// print one and silently not have it. This puts every unit in play and checks each keyword that is
// printed on its own line. Promo printings are not covered: they use their own ids.

const BASE_SETS = /^(SOR|SHD|TWI|JTL|LOF|SEC|IBH|LAW|ASH|TS26|HMW|IC27)_/;
const PRINTED = ["Sentinel", "Ambush", "Grit", "Saboteur", "Shielded", "Overwhelm", "Hidden", "Raid", "Restore"];
const printedOn = (id: string) =>
  PRINTED.filter(k => new RegExp(`(^|\\n)\\s*${k}( \\d+)?\\s*(\\(|$|\\n)`).test(CardText(id) ?? ""));

describe("printed keywords are registered", () => {
  it("every base-set unit has each keyword printed on it", () => {
    const units = GetAllCardIds().filter(id => BASE_SETS.test(id) && CardType(id) === "Unit" && printedOn(id).length > 0);
    expect(units.length).toBeGreaterThan(400); // the scan is finding them
    const missing: string[] = [];
    for (const id of units) {
      const board = F.board();
      const g = F.load(CardArena(id) === "Space" ? board.WithSpaceUnitForPlayer(1, id) : board.WithGroundUnitForPlayer(1, id));
      const [unit] = [...g.state.player1.groundArena, ...g.state.player1.spaceArena];
      const has = CardKeywords(id, 1, unit.playId);
      const lost = printedOn(id).filter(k => !has.has(k));
      if (lost.length > 0) missing.push(`${id} ${CardTitle(id)}: ${lost.join(", ")}`);
    }
    expect(missing).toEqual([]);
  }, 120000);
});
