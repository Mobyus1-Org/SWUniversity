#!/usr/bin/env node
/**
 * Every To Do card on the implementation board, one per line with its text, so the easiest ones
 * can be picked by reading them. It does not rank anything.
 *
 *   node tests/tools/card-impl-next.mjs
 *
 * Line format:  ID|Title|<type><cost> [arena power/hp]|<flags>| text
 *   WIRED           the id already appears somewhere in src/ (partly built, or keyword-only)
 *   REPRINT=ID,ID*  other printings with the same title and subtitle; * = that id appears in src/
 *
 * Read-only: the lane comes from card-impl-board.mjs. Run from the repo root.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCards } from "./card-db.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, "../../src");
const ID = /\b[A-Z0-9]{3,4}_T?[0-9]{2,3}\b/g;

/** Card ids named anywhere in src/, ignoring the generated card data which names them all. */
function wiredIds(dir, out = new Set()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) wiredIds(full, out);
    else if (/\.tsx?$/.test(entry.name) && !/generated\.ts$/.test(entry.name)) {
      for (const [id] of fs.readFileSync(full, "utf8").matchAll(ID)) out.add(id);
    }
  }
  return out;
}

const todo = execFileSync("node", [path.join(HERE, "card-impl-board.mjs"), "--lane", "todo", "--ids"], {
  encoding: "utf8",
}).split("\n").filter(Boolean);

const cards = loadCards();
const byId = new Map(cards.map((c) => [c.id, c]));
const wired = wiredIds(SRC);
const flat = (s) => s.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();

for (const id of todo) {
  const c = byId.get(id);
  if (!c) {
    console.log(`${id}|(not in generated.ts)`);
    continue;
  }
  const reprints = cards
    .filter((x) => x.id !== id && x.title === c.title && x.subtitle === c.subtitle)
    .map((x) => x.id + (wired.has(x.id) ? "*" : ""));
  const flags = [wired.has(id) ? "WIRED" : "", reprints.length ? `REPRINT=${reprints.join(",")}` : ""]
    .filter(Boolean).join(" ");
  const stats = c.type === "Unit" || c.type === "Leader" ? ` ${c.arena} ${c.power}/${c.hp}` : "";
  const leader = c.leaderUnitText ? ` || DEPLOYED: ${flat(c.leaderUnitText)}` : "";
  console.log(`${id}|${c.title}|${c.type[0]}${c.cost ?? ""}${stats}|${flags}| ${flat(c.text)}${leader}`);
}
console.error(`${todo.length} card(s) in todo.`);
