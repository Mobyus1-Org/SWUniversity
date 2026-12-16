/**
 * Pipeline: hidden → review → (needs-work | test) → deployed. A puzzle's owner drives
 * `hidden`/`needs-work` → `review`; every other move is an Admin's (see puzzle-permissions.ts).
 */
export type PuzzleStatus = "hidden" | "review" | "needs-work" | "test" | "deployed";
export type PuzzleAccessLevel = "admin" | "preview" | "public";

export const ALL_STATUSES: PuzzleStatus[] = ["hidden", "review", "needs-work", "test", "deployed"];

/** Resolve a puzzle's status, honoring the new `status` field and falling back to legacy `deploy`. */
export function puzzleStatusOf(doc: { status?: string | null; deploy?: boolean | null }): PuzzleStatus {
  if (doc.status && (ALL_STATUSES as string[]).includes(doc.status)) {
    return doc.status as PuzzleStatus;
  }
  return doc.deploy ? "deployed" : "hidden";
}

/**
 * Statuses a given access level may see in the public listing, most-restricted last. Owners can
 * additionally see their own puzzles in any status; that is per-puzzle (`canView` in
 * puzzle-permissions.ts).
 */
export function visibleStatusesFor(level: PuzzleAccessLevel): PuzzleStatus[] {
  switch (level) {
    case "admin":
      return ["hidden", "review", "needs-work", "test", "deployed"];
    case "preview":
      return ["test", "deployed"];
    case "public":
      return ["deployed"];
  }
}

/** "all", plus whichever statuses the viewer may slice the puzzle list by. */
export type PuzzleStatusFilter = "all" | PuzzleStatus;

/**
 * Status-filter choices a viewer gets in the puzzle list UI.
 *
 * Admins can slice by every status. Preview users get a two-way "is this still under test?"
 * toggle — the only other status they can see is `deployed`, which is just the complement, so a
 * third button would carry no information. Public viewers see a single status, so no filter.
 */
export function statusFilterOptionsFor(level: PuzzleAccessLevel): PuzzleStatusFilter[] {
  switch (level) {
    case "admin":
      return ["all", "hidden", "review", "needs-work", "test", "deployed"];
    case "preview":
      return ["all", "test"];
    case "public":
      return [];
  }
}

/**
 * Level-only visibility (ownership ignored): what the public listing shows this level. Endpoints
 * must use `canView`, which also lets owners see their own puzzles.
 */
export function isPuzzleVisibleTo(status: PuzzleStatus, level: PuzzleAccessLevel): boolean {
  return visibleStatusesFor(level).includes(status);
}

/** Narrow untrusted input (request body) to a valid status, or null. */
export function parsePuzzleStatus(value: unknown): PuzzleStatus | null {
  return typeof value === "string" && (ALL_STATUSES as string[]).includes(value)
    ? (value as PuzzleStatus)
    : null;
}
