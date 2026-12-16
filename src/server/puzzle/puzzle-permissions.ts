import type { PuzzleAccessLevel, PuzzleStatus } from "@/server/puzzle/puzzle-status";
import { REVIEW_TAB_STATUSES, isPuzzleVisibleTo } from "@/server/puzzle/puzzle-status";

/**
 * The one place that answers "may this viewer see / edit / move this puzzle?". Every puzzle
 * endpoint and the puzzle UI go through it, so the rules cannot drift between them.
 *
 * Any signed-in user can build puzzles: ownership (`createdBy === userId`) is what grants a user
 * rights over a puzzle, and an Admin overrides everything. Pure and dependency-free (no DB, no
 * session) so it can be shared with client code and unit tested as a viewer × status × ownership
 * matrix.
 */

/** Who is looking: their access level plus, for signed-in users, their user id (ownership checks). */
export type PuzzleViewer = { level: PuzzleAccessLevel; userId?: string };

/** The slice of a puzzle the rules read. `createdBy` is absent on legacy puzzles (admin-owned). */
export type PermissionSubject = { status: PuzzleStatus; createdBy?: string | null };

export const REVIEW_NOTE_MAX = 1000;

/** True when the viewer is signed in and made this puzzle. Legacy (ownerless) puzzles are nobody's. */
export function isMine(viewer: PuzzleViewer, puzzle: PermissionSubject): boolean {
  return Boolean(viewer.userId) && puzzle.createdBy === viewer.userId;
}

/** Whether the viewer may open this puzzle at all (listing, load-by-id): public rules, or it is theirs. */
export function canView(viewer: PuzzleViewer, puzzle: PermissionSubject): boolean {
  return isPuzzleVisibleTo(puzzle.status, viewer.level) || isMine(viewer, puzzle);
}

/**
 * Whether a puzzle belongs on the main Puzzles tab. That tab shows what the viewer's level shows
 * everyone; a member's own work-in-progress lives on the Editor tab instead, and for Admins the
 * member submissions (user-hidden / review / needs-work) live on the Review tab.
 */
export function showsOnMainTab(viewer: PuzzleViewer, puzzle: PermissionSubject): boolean {
  if (viewer.level === "admin" && REVIEW_TAB_STATUSES.includes(puzzle.status)) return false;
  return isPuzzleVisibleTo(puzzle.status, viewer.level);
}

/** Owners edit only while the puzzle is theirs to work on; Admins edit anything. */
export function canEdit(viewer: PuzzleViewer, puzzle: PermissionSubject): boolean {
  if (viewer.level === "admin") return true;
  return isMine(viewer, puzzle) && (puzzle.status === "user-hidden" || puzzle.status === "needs-work");
}

/**
 * Admins move any status to any status. An owner may submit (`user-hidden`/`needs-work` → `review`)
 * or withdraw (`review` → `user-hidden`) their own puzzle, and nothing else.
 */
export function canMoveStatus(viewer: PuzzleViewer, puzzle: PermissionSubject, to: PuzzleStatus): boolean {
  if (viewer.level === "admin") return true;
  if (!isMine(viewer, puzzle)) return false;
  if (to === "review") return puzzle.status === "user-hidden" || puzzle.status === "needs-work";
  if (to === "user-hidden") return puzzle.status === "review";
  return false;
}

/**
 * Deleting is permanent, so it is as tight as editing: Admins delete anything; an owner only while
 * the puzzle is still in progress (`user-hidden`/`needs-work`). Once submitted, or live, it is the
 * Admin's call (an owner can Withdraw a review puzzle first if they change their mind).
 */
export function canDelete(viewer: PuzzleViewer, puzzle: PermissionSubject): boolean {
  return canEdit(viewer, puzzle);
}

/** Any signed-in user can build puzzles. */
export function canCreate(viewer: PuzzleViewer): boolean {
  return viewer.level === "admin" || Boolean(viewer.userId);
}

export type PuzzleTab = "puzzles" | "review" | "editor";

/**
 * Tabs on the puzzle screen. Signed-out visitors see no tabs (just the list); members get Editor;
 * Admins also get the Review queue.
 */
export function puzzleTabsFor(viewer: PuzzleViewer): PuzzleTab[] {
  if (viewer.level === "admin") return ["puzzles", "review", "editor"];
  if (viewer.userId) return ["puzzles", "editor"];
  return [];
}

/** Review tab (Admins only): member submissions, from drafts through to sent-back. */
export function inReviewQueue(viewer: PuzzleViewer, puzzle: PermissionSubject): boolean {
  return viewer.level === "admin" && REVIEW_TAB_STATUSES.includes(puzzle.status);
}

/**
 * Editor tab: the viewer's own puzzles, split into the ones they are working on (including live
 * ones, shown locked) and the ones currently with an Admin. `null` = not theirs.
 */
export function editorSection(viewer: PuzzleViewer, puzzle: PermissionSubject): "mine" | "in-review" | null {
  if (!isMine(viewer, puzzle)) return null;
  return puzzle.status === "review" ? "in-review" : "mine";
}

/** Trim and cap an admin-supplied reviewer note; anything that is not a string is "no note". */
export function normalizeReviewNote(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, REVIEW_NOTE_MAX);
}
