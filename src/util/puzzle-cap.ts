import { puzzleStatusOf } from "@/server/puzzle/puzzle-status";

/**
 * Per-user limit on puzzles that haven't been deployed. Keeps open signups from filling the
 * database with drafts. Deployed puzzles don't count: they've been through review, and only an
 * Admin can remove them, so counting them would lock a successful author out for good.
 *
 * The number is intentionally never shown to users. Admins raise one person's limit by setting
 * `puzzleCap` on their user document in Mongo; Admins themselves are exempt.
 */
export const DEFAULT_PUZZLE_CAP = 25;

export const PUZZLE_CAP_MESSAGE =
  "You've reached the maximum number of in-progress puzzles. In order to create a new puzzle, you'll first need to delete an existing one.";

/** The user's cap: their `puzzleCap` override when it is a sane non-negative integer, else the default. */
export function resolvePuzzleCap(override: unknown): number {
  return typeof override === "number" && Number.isInteger(override) && override >= 0
    ? override
    : DEFAULT_PUZZLE_CAP;
}

/** How many of a user's puzzles count against their cap (everything not deployed). */
export function countTowardCap(docs: Array<{ status?: string | null; deploy?: boolean | null }>): number {
  return docs.filter((d) => puzzleStatusOf(d) !== "deployed").length;
}
