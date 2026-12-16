import { connectToDatabase } from "@/server/db";
import { PuzzleModel } from "@/server/models/Puzzle";
import { UserModel } from "@/server/models/User";
import { countTowardCap, resolvePuzzleCap } from "@/util/puzzle-cap";

/** True when this user already holds as many undeployed puzzles as their cap allows. Callers exempt Admins. */
export async function isAtPuzzleCap(userId: string): Promise<boolean> {
  await connectToDatabase();
  const user = await UserModel.findById(userId).select("puzzleCap").lean();
  const cap = resolvePuzzleCap((user as { puzzleCap?: unknown } | null)?.puzzleCap);
  const owned = await PuzzleModel.find({ createdBy: userId }).select("status deploy").lean();
  return countTowardCap(owned) >= cap;
}
