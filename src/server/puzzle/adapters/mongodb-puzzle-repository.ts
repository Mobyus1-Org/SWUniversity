import { connectToDatabase } from "@/server/db";
import { PuzzleModel } from "@/server/models/Puzzle";
import type { PuzzleRepository, PuzzleData, PermissionSubjectWithId } from "../puzzle-repository";
import type { RawPuzzleGameState } from "./puzzle-runtime";
import { DEFAULT_PUZZLE_IMAGE } from "@/util/puzzle-image";
import { puzzleStatusOf } from "@/server/puzzle/puzzle-status";
import type { PuzzleStatus } from "@/server/puzzle/puzzle-status";
import { canView } from "@/server/puzzle/puzzle-permissions";
import type { PuzzleViewer } from "@/server/puzzle/puzzle-permissions";
import type { PuzzleDocument } from "@/server/models/Puzzle";
import { asWinCondition } from "@/util/puzzle-win-condition";

type PuzzleDocWithId = PuzzleDocument & { _id: { toString(): string } };

function toPuzzleData(doc: PuzzleDocWithId): PuzzleData {
  return {
    id: doc._id.toString(),
    name: doc.name,
    description: doc.description ?? "",
    infoText: doc.infoText ?? "",
    difficulty: doc.difficulty,
    initialGamestate: doc.initialGamestate as RawPuzzleGameState,
    status: puzzleStatusOf(doc),
    createdBy: doc.createdBy || undefined,
    reviewNote: doc.reviewNote ?? "",
    author: doc.author ?? "",
    inspiredBy: doc.inspiredBy,
    intendedSolution: doc.intendedSolution ?? [],
    hints: doc.hints ?? [],
    alternateFailExplanation: doc.alternateFailExplanation ?? "",
    solutionComment: doc.solutionComment ?? "",
    winCondition: asWinCondition(doc.winCondition),
    assetPath: doc.assetPath || DEFAULT_PUZZLE_IMAGE,
  };
}

export class MongoDBPuzzleRepository implements PuzzleRepository {
  private async connect() {
    await connectToDatabase();
  }

  async list(viewer: PuzzleViewer): Promise<PuzzleData[]> {
    await this.connect();
    const docs = await PuzzleModel.find().lean();
    return docs
      .map((doc) => toPuzzleData(doc as PuzzleDocWithId))
      .filter((p) => canView(viewer, p));
  }

  async find(id: string): Promise<PermissionSubjectWithId | null> {
    await this.connect();
    const doc = await PuzzleModel.findById(id).select("status deploy createdBy").lean();
    if (!doc) return null;
    return { id: doc._id.toString(), status: puzzleStatusOf(doc), createdBy: doc.createdBy || undefined };
  }

  async delete(id: string): Promise<boolean> {
    await this.connect();
    const res = await PuzzleModel.deleteOne({ _id: id });
    return res.deletedCount > 0;
  }

  async setStatus(id: string, status: PuzzleStatus, reviewNote = ""): Promise<PuzzleData | null> {
    await this.connect();
    const doc = await PuzzleModel.findByIdAndUpdate(
      id,
      { status, reviewNote: status === "needs-work" ? reviewNote : "" },
      { new: true, lean: true },
    );
    return doc ? toPuzzleData(doc as PuzzleDocWithId) : null;
  }

  async load(id: string): Promise<RawPuzzleGameState> {
    await this.connect();
    const doc = await PuzzleModel.findById(id).lean();
    if (!doc) throw new Error(`Puzzle "${id}" not found.`);
    return doc.initialGamestate as RawPuzzleGameState;
  }

  async save(puzzle: PuzzleData, ownerId?: string, initialStatus?: PuzzleStatus): Promise<PuzzleData> {
    await this.connect();

    if (puzzle.id) {
      const doc = await PuzzleModel.findByIdAndUpdate(
        puzzle.id,
        {
          name: puzzle.name,
          description: puzzle.description,
          infoText: puzzle.infoText ?? "",
          difficulty: puzzle.difficulty,
          initialGamestate: puzzle.initialGamestate,
          author: puzzle.author ?? "",
          inspiredBy: puzzle.inspiredBy,
          intendedSolution: puzzle.intendedSolution ?? [],
          hints: puzzle.hints ?? [],
          alternateFailExplanation: puzzle.alternateFailExplanation ?? "",
          solutionComment: puzzle.solutionComment ?? "",
          winCondition: asWinCondition(puzzle.winCondition),
          // Absent = leave the stored image alone (non-admin edits must not reset an admin-set one).
          ...(puzzle.assetPath !== undefined ? { assetPath: puzzle.assetPath || DEFAULT_PUZZLE_IMAGE } : {}),
        },
        { new: true, lean: true },
      );
      if (!doc) throw new Error(`Puzzle "${puzzle.id}" not found.`);
      return { ...puzzle, id: doc._id.toString() };
    }

    const doc = await PuzzleModel.create({
      ...(ownerId ? { createdBy: ownerId } : {}),
      ...(initialStatus ? { status: initialStatus } : {}),
      name: puzzle.name,
      description: puzzle.description,
      infoText: puzzle.infoText ?? "",
      difficulty: puzzle.difficulty,
      initialGamestate: puzzle.initialGamestate,
      author: puzzle.author ?? "",
      inspiredBy: puzzle.inspiredBy,
      intendedSolution: puzzle.intendedSolution ?? [],
      hints: puzzle.hints ?? [],
      alternateFailExplanation: puzzle.alternateFailExplanation ?? "",
      solutionComment: puzzle.solutionComment ?? "",
      winCondition: asWinCondition(puzzle.winCondition),
      assetPath: puzzle.assetPath || DEFAULT_PUZZLE_IMAGE,
    });
    return { ...puzzle, id: doc._id.toString() };
  }
}
