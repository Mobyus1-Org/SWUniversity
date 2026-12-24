---
name: swuniversity-priority-next-todo
description: Use when the user wants to pick the next cards to build from this repo's card implementation board - "scan the TODO lane", "next 50 easiest cards", "what should we queue next", "move easy cards to Priority". Takes --num N (default 50). Only for THIS repo (swuniversity), not other SWU-named projects.
argument-hint: "[--num N]"
---

# SWUniversity: Next To Do Cards for Priority

Picks the `N` easiest cards in the **To Do** lane, moves them to **Priority** in build order, and
reports them. Building them is `swuniversity-implement-priority-batch`.

`N` comes from `--num N` in the arguments. No `--num` means **50**. If To Do holds fewer than `N`,
pick all of them that are not hard (see below) and say so.

Invoking this skill authorizes the move: do not stop to ask between ranking and moving. If the
user asks only to see the list ("just scan", "don't move anything"), skip step 3.

## 1. Scan

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null
node tests/tools/card-impl-next.mjs > <scratchpad>/todo.txt
```

Read **every** line of the output, in chunks if needed. Ranking from a grep or the first page
misses the easy cards at the end of the alphabet.

## 2. Rank

Easiest first:

| Order | Kind of card |
|---|---|
| 1 | `REPRINT=` with a `*`: another printing is already built (check the text matches) |
| 2 | No work beyond registration: printed keywords only |
| 3 | One effect the engine clearly already does: damage, heal, draw, ready, exhaust, defeat, bounce, capture, tokens, stat buffs, discounts, play/attack with a unit |
| 4 | Two or three such effects, or one with a condition or an opponent's choice |
| 5 | Needs a new hook or rule: damage prevention or replacement, "can't" restrictions, new reactions, delayed effects |
| Leave out | New subsystems: extra phases or turns, "name a card", two attackers at once, control of another player |

**Tier 1** is orders 1–3, **Tier 2** is 4–5. `WIRED` means some code exists already; check what is
missing before counting it as easy.

### What "hard" looks like

The repo owner's reference list of cards that are **not** easy. A card here never counts as
Tier 1 or 2, and neither does another printing of it. A To Do card whose text works like one of
these (same mechanic, different wording) is hard too. Some are already built; they stay listed
as the yardstick.

| Rank | Card | Why it is hard |
|---|---|---|
| Hardest | SEC_122 Vuutun Palaa | units pay costs as resources |
| Second | TWI_116 Clone | enters play as a copy of another unit |
| Very hard | LAW_072 Max Rebo | extra regroup phase |
| Very hard | IC27_147 Asajj Ventress | swaps in from hand mid-attack |

| Also hard | What it touches |
|---|---|
| TWI_135 Darth Maul | attacks two units at once |
| JTL_014 Admiral Trench | |
| JTL_053 The Ghost | shares its keywords with other units |
| JTL_083 Pantoran Starship Thief | becomes an upgrade and takes control |
| JTL_094 Luke Skywalker | upgrade turns back into a unit |
| JTL_105 The Starhawk | changes how all costs are paid |
| JTL_171 Targeting Computer | reassigns who chooses indirect damage |
| JTL_213 Sidon Ithano | attaches to an enemy unit as an upgrade |
| LOF_016 Qui-Gon Jinn | bounce, then play something cheaper |
| LOF_105 Oppo Rancisis | gains keywords from other units |
| LOF_148 Rey | reveal when drawn |
| SEC_012 Cassian Andor | "can't be attacked" and "isn't defeated" rules |
| SEC_018 DJ | your own unit captures the card you play |
| SEC_188 Darth Traya | readies a non-unit leader |
| LAW_036 Obi-Wan Kenobi, LOF_056 Size Matters Not | overrides printed power and HP |
| TS26_34 Fives | borrows another unit's When Played |
| ASH_001 The Armorer | plays upgrades from resources |
| ASH_002 Fennec Shand | exhausts a unit as a cost, then plays ready |
| ASH_245 Eye of Sion | search and play for free, budget from live power |
| HMW_004 Grand Moff Tarkin | leader that deploys as a different unit |
| HMW_049 Greater Sarlacc | defeats resources to reduce its own cost |
| HMW_145 Origin Tree Shyyyo | discounts that change with each unit played |
| IC27_035 Yoda | prevents combat damage both ways |
| IC27_119 Sabine Wren | |

If `N` cannot be filled without hard cards, pick fewer and say how many were left out and why.

Save the picked ids, one per line in rank order, to `<scratchpad>/next-todo.txt`. Before
moving anything, confirm the file holds exactly the number picked, all distinct, every one in
`todo.txt` and none on the hard list.

## 3. Move

Writes need an admin session in `CARD_IMPL_COOKIE` (`swu_session=...`). If it is not set and the
user has not already allowed reading it from their browser, ask for it. Never print it. Without
it, report the list and say the move did not happen.

```bash
while read -r id; do
  node tests/tools/card-impl.mjs --base https://www.swuniversity.net --card "$id" --status priority </dev/null >/dev/null \
    || echo "FAILED $id"
done < <scratchpad>/next-todo.txt
node tests/tools/card-impl-board.mjs --lane priority
```

Move one at a time in file order: each card is appended to the end of Priority, so file order
becomes rank. Then compare the lane with the file.

## 4. Report

- How many were moved, their rank range in Priority (cards already there stay ahead), how many
  remain in To Do, and any that failed.
- That difficulty was judged from card text, not checked against the engine.
- A table per tier: set (with count) → card numbers and titles.
- What makes the leftovers hard, in a sentence with two or three examples.

## Common mistakes

| Mistake | Result |
|---|---|
| Reporting the move without reading the lane back | A failed write goes unnoticed |
| Ranking by cost or set instead of text | A cheap card can need a whole new mechanic |
| Moving the whole lane or a re-scanned list | Only the ids in `next-todo.txt` were picked |
