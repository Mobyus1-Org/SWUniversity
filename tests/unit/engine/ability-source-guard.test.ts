import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

// A unit that has lost its abilities must not still be handing them out: a buff, a granted keyword, a
// reaction. `Unit.LostAbilities()` only helps where code asks it, so this scans the engine for places
// that pick a unit out BY CARD ID (which is how an ability's source is found) without asking.
//
// An offender needs `!Unit.FromInterface(u).LostAbilities()` on the source. If the lookup really isn't
// reading an ability, add it to NOT_AN_ABILITY with the reason.

/** "<file>: <cardId>" lookups that read something other than the unit's ability. */
const NOT_AN_ABILITY: Record<string, string> = {
  "when-played.ts: TWI_T01": "picks Battle Droid tokens as targets (TS26_49)",
  "dispatch-listener.ts: TWI_T01": "picks Battle Droid tokens as targets (TS26_49)",
  "core-functions.ts: TS26_T01": "picks a Droid token to take an upgrade (TWI_069)",
};

const ENGINE_DIR = path.join(process.cwd(), "src", "server", "engine");
const CARD_ID = `"[A-Z0-9]+_[A-Z0-9]+"`;
/** Collections that don't hold units in play (their cards have no live abilities to lose, or have their own helpers). */
const NOT_UNITS = /upgrades|\.hand\b|hand\)|discard|\bdeck\b|resources|effects|roundState|trigger|captives/i;
const CHECKED = /LostAbilities|\bactive\(/;

const lineOf = (src: string, index: number) => src.slice(0, index).split("\n").length;

/** The text of the block opening at the brace that ends at `open`. */
function block(src: string, open: number): string {
  let depth = 1;
  let i = open;
  while (i < src.length && depth > 0) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") depth--;
    i++;
  }
  return src.slice(open, i);
}

/** Every unguarded ability-source lookup in `src`, as { line, cardId }. */
function unguarded(src: string): { line: number; cardId: string }[] {
  const found: { line: number; cardId: string }[] = [];
  const idOf = (text: string) => text.match(new RegExp(CARD_ID))?.[0].slice(1, -1) ?? "switch";

  // A loop over units that reads a card id (a switch or an if) and never asks.
  for (const loop of src.matchAll(/for\s*\(\s*(?:const|let)\s+(\w+)\s+of\s+([^\n]*?)\)\s*\{\n/g)) {
    const [, v, collection] = loop;
    if (NOT_UNITS.test(collection) || !/unit|arena|allies|friend/i.test(collection)) continue;
    const body = block(src, loop.index + loop[0].length);
    const read = body.match(new RegExp(`switch\\s*\\(\\s*${v}\\.cardId\\s*\\)|\\b${v}\\.cardId\\s*[!=]==?\\s*${CARD_ID}`));
    if (read && !CHECKED.test(body)) found.push({ line: lineOf(src, loop.index), cardId: idOf(read[0]) });
  }

  const lines = src.split("\n");
  lines.forEach((line, i) => {
    // `.some/.find/.filter(u => u.cardId === "X_1")` on a collection of units.
    const lookup = line.match(new RegExp(`\\.(?:some|find|filter)\\(\\s*\\(?(\\w+)\\)?\\s*=>[^\\n]*\\b\\1\\.cardId\\s*===?\\s*(${CARD_ID})`));
    if (lookup && !NOT_UNITS.test(lines.slice(Math.max(0, i - 1), i + 1).join(" ")) && !CHECKED.test(lines.slice(i, i + 5).join("\n"))) {
      found.push({ line: i + 1, cardId: lookup[2].slice(1, -1) });
    }
    // UnitIsInPlay() answers whether the card is there, not whether it still does anything.
    const present = line.match(new RegExp(`\\bUnitIsInPlay\\((${CARD_ID})`));
    if (present) found.push({ line: i + 1, cardId: present[1].slice(1, -1) });
  });
  return found;
}

function engineFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return engineFiles(full);
    return entry.name.endsWith(".ts") && !/generated|mock|generator/.test(entry.name) ? [full] : [];
  });
}

describe("abilities are only read from units that still have them", () => {
  it("the scan catches each unguarded shape and passes a guarded one", () => {
    const bad = [
      `for (const u of GetUnitsForPlayer(p)) {\n  if (u.cardId === "SOR_001") power += 1;\n}`,
      `for (const u of units) {\n  switch (u.cardId) {\n  }\n}`,
      `const has = GetUnitsForPlayer(p).some(u => u.cardId === "SOR_002");`,
      `return UnitIsInPlay("TWI_255");`,
    ];
    for (const sample of bad) expect(unguarded(sample), sample).not.toHaveLength(0);
    expect(unguarded(`for (const u of units) {\n  if (u.cardId !== "SOR_001" || Unit.FromInterface(u).LostAbilities()) continue;\n}`)).toEqual([]);
  });

  it("every exception still matches something in the engine", () => {
    const seen = new Set(engineFiles(ENGINE_DIR).flatMap(file =>
      unguarded(fs.readFileSync(file, "utf8")).map(hit => `${path.basename(file)}: ${hit.cardId}`)));
    expect(Object.keys(NOT_AN_ABILITY).filter(key => !seen.has(key))).toEqual([]);
  });

  it("no engine code picks an ability's source without checking it", () => {
    const offenders: string[] = [];
    for (const file of engineFiles(ENGINE_DIR)) {
      const name = path.basename(file);
      for (const { line, cardId } of unguarded(fs.readFileSync(file, "utf8"))) {
        if (!NOT_AN_ABILITY[`${name}: ${cardId}`]) offenders.push(`${name}:${line} ${cardId}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
