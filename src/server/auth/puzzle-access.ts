import { connectToDatabase } from "@/server/db";
import type { AuthSession } from "@/server/auth/session";
import type { PuzzleAccessLevel } from "@/server/puzzle/puzzle-status";
import type { PuzzleViewer } from "@/server/puzzle/puzzle-permissions";

/** True when `username` is listed in the `previewUsers` array of the single `authz` doc. */
export async function isPreviewUser(username: string): Promise<boolean> {
  try {
    const mongoose = await connectToDatabase();
    const coll = mongoose.connection.collection("authz");
    const authz = (await coll.findOne({})) as unknown as { previewUsers?: unknown } | null;
    const previewUsers = authz && Array.isArray(authz.previewUsers)
      ? (authz.previewUsers as string[])
      : [];
    return previewUsers.includes(username);
  } catch (err) {
    console.error("authz check failed", err);
    return false;
  }
}

/**
 * The viewer's puzzle access — the single source of truth for which puzzles they may see, edit or
 * move. Admins see everything; preview users additionally see Test puzzles; everyone else is
 * public. Any signed-in user also carries their id, which makes their own puzzles theirs to
 * see/edit/submit at every level.
 */
export async function puzzleViewer(session: AuthSession | null): Promise<PuzzleViewer> {
  if (!session) return { level: "public" };
  const userId = session.user.id;
  if (session.user.role === "admin") return { level: "admin", userId };
  return { level: (await isPreviewUser(session.user.username)) ? "preview" : "public", userId };
}

/** Level only — for page props that just need to pick UI affordances. */
export async function puzzleAccessLevel(session: AuthSession | null): Promise<PuzzleAccessLevel> {
  return (await puzzleViewer(session)).level;
}
