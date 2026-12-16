import type { RawPuzzleGameState } from "./adapters/puzzle-runtime";
import type { PuzzleStatus } from "@/server/puzzle/puzzle-status";
import type { PuzzleViewer } from "@/server/puzzle/puzzle-permissions";
import type { PuzzleWinCondition } from "@/util/puzzle-win-condition";

export type PuzzleData = {
  id: string;
  name: string;
  description: string;
  infoText: string;
  difficulty: number;
  initialGamestate: RawPuzzleGameState;
  status: PuzzleStatus;
  /** Owner's user id; absent on legacy puzzles. Set by the server, never trusted from the client. */
  createdBy?: string;
  /** Admin feedback shown to the owner while the puzzle is `needs-work`. */
  reviewNote?: string;
  author: string;
  inspiredBy?: string;
  intendedSolution: string[];
  hints: string[];
  /** Why the puzzle is lost once it reaches the regroup phase (see regroup-failure spec). */
  alternateFailExplanation?: string;
  /** Optional author note shown under the byline in the solved/solution dialog. */
  solutionComment?: string;
  /** What the player must do to win; absent means "deal-lethal". */
  winCondition?: PuzzleWinCondition;
  /** Select-menu thumbnail, relative to public/assets/ (e.g. "puzzles/mandalore.png"). */
  assetPath?: string;
};

export type PermissionSubjectWithId = { id: string; status: PuzzleStatus; createdBy?: string };

export interface PuzzleRepository {
  list(viewer: PuzzleViewer): Promise<PuzzleData[]>;
  /** The puzzle's status + owner without its board, for permission checks. Null if it does not exist. */
  find(id: string): Promise<PermissionSubjectWithId | null>;
  load(id: string): Promise<RawPuzzleGameState>;
  /** `ownerId` and `initialStatus` apply on create only; edits never change owner or status. */
  save(puzzle: PuzzleData, ownerId?: string, initialStatus?: PuzzleStatus): Promise<PuzzleData>;
  /** Permanently remove a puzzle. Returns whether one was deleted. */
  delete(id: string): Promise<boolean>;
  /** Set status; `reviewNote` is stored for `needs-work` and cleared for every other status. */
  setStatus(id: string, status: PuzzleStatus, reviewNote?: string): Promise<PuzzleData | null>;
}
