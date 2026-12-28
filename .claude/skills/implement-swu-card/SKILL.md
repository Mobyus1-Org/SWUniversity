---
name: implement-swu-card
description: Use when the user says "implement SWU card [SET_XYZ]" or "implement SWU cards X, Y, Z" — triggers brainstorming per card, then jumps directly to TDD after each approach is chosen, skipping spec doc and writing-plans
---

# Implement SWU Card

## Overview

When the user requests one or more SWU card implementations, explore each card's mechanics via brainstorming, pick an approach, then implement directly with TDD. Skip spec documents and plans — individual card implementations are small and follow established codebase patterns.

**Batch max: 50 cards per session.** If given more, implement the first 50 and tell the user to start a new session for the rest.

## Workflow

### Single card

```dot
digraph swu_card_single {
    "User: implement SWU card SET_XYZ" [shape=doublecircle];
    "Invoke superpowers:brainstorming\n(explore → propose approaches)" [shape=box];
    "User approves approach" [shape=diamond];
    "TDD + implement" [shape=box];
    "After-implementation steps" [shape=doublecircle];

    "User: implement SWU card SET_XYZ" -> "Invoke superpowers:brainstorming\n(explore → propose approaches)";
    "Invoke superpowers:brainstorming\n(explore → propose approaches)" -> "User approves approach";
    "User approves approach" -> "TDD + implement" [label="yes"];
    "User approves approach" -> "Invoke superpowers:brainstorming\n(explore → propose approaches)" [label="no, revise"];
    "TDD + implement" -> "After-implementation steps";
}
```

### Batch (2–50 cards)

Brainstorm all cards upfront — propose an approach for each card in a single message, grouped by similarity where possible. User approves all (or revises individual ones). Then implement each card sequentially via TDD, running the full test suite once at the end.

```dot
digraph swu_card_batch {
    "User: implement SWU cards A, B, C" [shape=doublecircle];
    "Invoke superpowers:brainstorming\n(explore all cards, propose approach per card)" [shape=box];
    "User approves all approaches" [shape=diamond];
    "Implement card A (TDD)" [shape=box];
    "Implement card B (TDD)" [shape=box];
    "Implement card C (TDD)" [shape=box];
    "Run full test suite once" [shape=box];
    "After-implementation steps\n(tracker update per card)" [shape=doublecircle];

    "User: implement SWU cards A, B, C" -> "Invoke superpowers:brainstorming\n(explore all cards, propose approach per card)";
    "Invoke superpowers:brainstorming\n(explore all cards, propose approach per card)" -> "User approves all approaches";
    "User approves all approaches" -> "Implement card A (TDD)";
    "Implement card A (TDD)" -> "Implement card B (TDD)";
    "Implement card B (TDD)" -> "Implement card C (TDD)";
    "Implement card C (TDD)" -> "Run full test suite once";
    "Run full test suite once" -> "After-implementation steps\n(tracker update per card)";
}
```

## What to Skip

Once the user approves an approach — **stop the brainstorming checklist here**. This skill OVERRIDES the remaining brainstorming checklist steps. Do NOT:

- ~~Write a spec document~~ (`docs/superpowers/specs/...`)
- ~~Write an implementation plan~~ (`docs/superpowers/plans/...`)
- ~~Invoke `superpowers:writing-plans`~~

**Do instead:** Invoke `superpowers:test-driven-development` and implement.

## What "Implement Directly" Means (per card)

**Before writing any code**, use TodoWrite to create a task list that includes every card AND the tracker update step. Example for two cards:

```
[ ] Implement Card A (TDD)
[ ] Implement Card B (TDD)
[ ] Run full test suite
[ ] Mark Card A done in sor-implement.md
[ ] Mark Card B done in sor-implement.md
```

The tracker update task must be in the list from the start — not added later. This keeps it visible and prevents it from being skipped.

Then per card:

1. Add the card helper entry to `tests/card-helpers.ts` (if missing)
2. Write failing tests in `tests/unit/<set>/<card-title>.test.ts`
3. Implement the engine changes to make tests pass
4. **For a new `Action [...]` ability, add its button text** to `src/server/engine/move-labels.ts` (without it the button reads "Action"). Nothing in the frontend needs registering: the screen follows the engine's `legalMoves`.
5. **Pass the Definition of Done gate below** (every clause of the card text → code + test) before considering the card complete
6. In a batch: proceed to next card. In a single: run full test suite now.

Follow the conventions in memory: card test files go in `tests/unit/<set>/`, named `<card-title>.test.ts`. Use `Cards.*` helpers — never raw card ID strings.

## Cross-reference other SWU engines first (if any are recorded)

Other open-source SWU engines may be checked out locally. **Look for a memory named
`reference-sibling-swu-engines`** — if it exists it names them and where each keeps its per-card
implementations and per-card test files. No memory, or a path in it that no longer exists, means
skip this step; it is never a blocker.

Read the card there BEFORE designing, mainly for **test scenarios**. Those projects have already
found the edge cases this repo tends to miss on a first pass: trigger ordering, the decline branch
of a "may", self vs "another" exclusions, budgets computed from live state rather than printed
values, and what happens with an empty deck or zone.

They index by card NAME rather than `SET_NNN`, so search on the title.

**Never name them, or any local path, in committed code, comments, commit messages or Discord
summaries** — that includes this file. They are a private thinking aid, not a citation. Write the
comment in this repo's own terms: explain the rule and the mechanism, never where the idea came
from. Their design is also not authoritative — this engine's conventions and the printed card text
win every disagreement.

## Writing card tests (fixture pitfalls)

Most wasted debug cycles come from wrong test *fixtures*, not wrong engine code. Before blaming the engine when a card test fails, suspect the fixture — several times a "bug" was the test setup being wrong while the engine was right.

- **Pull stats from `generated.ts`, never from memory.** Cost / power / HP / arena / traits live in separate parallel maps (`cardCost`, `cardPower`, `cardHp`, `cardArena`, …). Confirm the exact values and the arena (Ground vs Space) for every card in the fixture — a unit you assumed was 3/7 space may be 4/6 ground.
- **Over-fill resources.** Aspect penalties make a card's effective cost higher than its printed cost, so `FillResourcesForPlayer(p, ..., <printed cost>)` can leave it unplayable with a silent "cannot afford". Fill generously (e.g. 14) unless the test is specifically about resource limits.
- **Account for what the engine does to the fixture before your assertion.** A unit that dies to counter-damage never reaches its own When-Attack-Ends / When-Defeated trigger; a `–X/–X` debuff can legitimately defeat a unit whose existing damage now exceeds its reduced HP; the engine tolerates 0-HP units sitting in play, so an unconditional sweep is wrong. If the fixture needs the attacker to *survive* to fire a late trigger, give the defender 0 power.
- **Always write the control case.** Alongside "the ability does X", assert "the same setup *without* the ability does not do X" — that's what proves your code is what caused the effect, not something incidental.

### Test the mechanic at its latest lifecycle point

When a card plugs into a shared or multi-stage mechanic (a grant that is later cleaned up, a keyword lent for one attack, anything with trigger ordering), the dangerous bug is the one that only shows when the borrowed ability fires at the *last* possible moment — e.g. a granted "When Attack Ends" ability read *after* the grant was already cleared. Such a bug passes every test whose cards happen to fire earlier. So order your cases by pipeline depth and include one that exercises the mechanic at its latest stage; don't rely on later cards to surface it.

## Activatable abilities

The puzzle screen, the solver and the public endpoint all take what is clickable from `legalMoves` (`src/server/engine/legal-moves.ts`), which asks `ActionAbilities()` and the checks in `move-checks.ts`. So an `Action [...]` is visible once `ActionAbilities()` offers it. Add a test that asserts the move is listed when the ability is usable and absent when it is not. If the ability has a new precondition that would make the handler refuse it, put that check in `move-checks.ts`, never only in the handler.

## Definition of Done (completeness gate)

A card is **done only when you are ≥94% confident that every clause of its printed card text is both implemented AND covered by a unit test.** Do not mark it done, remove its tracker entry, or move to the next card until this gate passes.

That confidence is not a gut feeling — you earn it by enumeration, because partial implementations are invisible (a card can have one keyword wired and another clause entirely missing, and it still "looks" done):

1. **Re-read the full card text from the card-db** — pull it from the ability/`cardText` map in `src/server/engine/card-db/generated.ts` for the exact ID. Do not work from memory of the card.
2. **Split it into discrete clauses.** Each of these is a separate clause: every keyword (Saboteur, Sentinel, Shielded, Raid, Ambush, Overwhelm, Bounty…), every triggered ability ("When…", "On Attack", "When Defeated"), every activated/action ability, every conditional ("If…"), every optional ("You may…"), and every targeting restriction ("costs 2 or less", "non-leader", "in this arena").
3. **Map each clause to (a) a code path that implements it and (b) a test that exercises it.** For "may"/optional clauses, the test must cover *both* the accept and the decline branch. A granted keyword counts as a clause — confirm it's wired through its dictionary (e.g. `keyword-dictionaries.ts/`) AND has a test, not merely assumed.
4. **Account for ≥94% of the text this way.** The small remainder is only for genuinely non-executable flavor text. If any *mechanical* clause is unaccounted for, the card is **NOT done** — implement and test it, or surface it as an explicit blocker to the user. "The main ability works, the rest is an edge case" does not clear the gate.
5. **An `Action [...]` appears in `legalMoves`** exactly when it can be used (see Activatable abilities above).

State the clause→code→test mapping (briefly) when you report the card complete, so the coverage is visible rather than asserted.

## After Implementation

Check for a `<set>-implement.md` file in the project root — e.g., `SOR_105` → `sor-implement.md`. For each implemented card:

1. **Remove** the card's entire `###` entry block from its current section (e.g. "Unimplemented – COMPLEX").
2. **Update the summary table** at the top: increment `Implemented` by 1, decrement the card's prior status count (e.g. `Unimplemented – Complex`) by 1.

Do not just update the Notes text — the entry must be deleted and the counts must change. Mark the tracker todo complete.

**This step is not optional.** It was already in your TodoWrite list — check it off.

## Red Flags

- About to invoke `superpowers:writing-plans` or create a file under `docs/superpowers/` → stop, wrong path
- Given more than 50 cards → implement the first 50 only, tell user to continue in a new session
- Marking a card done after wiring only one of its abilities/keywords → not done; every clause needs code + test (see Definition of Done)
- Declaring done from memory of the card without re-reading its full text from `generated.ts` → re-read and enumerate clauses first
- A refusal written only in a dispatch handler → the move is still listed and then fails; checks belong in the blocker both use
- "The main ability works, the rest is an edge case / flavor" → each mechanical clause is in scope, including optional "may" branches
- A card grants a keyword and you assumed it "just works" → verify it's wired through its dictionary and has a test
- Card test fails and you start editing the engine → first suspect the fixture (wrong stats-from-memory, under-filled resources hitting an aspect penalty, attacker died before its late trigger). See Writing card tests.
- Card touches a shared/lifecycle mechanic (granted keyword, cleaned-up effect, trigger ordering) and every test happens to fire it early → add a case that exercises it at the mechanic's latest stage, or a late-firing bug ships green.
