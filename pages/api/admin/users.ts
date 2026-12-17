import type { NextApiRequest, NextApiResponse } from "next";

import { requireAdminApi } from "@/server/auth/guards";
import { methodNotAllowed } from "@/server/auth/http";
import { connectToDatabase } from "@/server/db";
import { assertRequiredEnv } from "@/server/env";
import { PasswordResetCodeModel } from "@/server/models/PasswordResetCode";
import { SessionModel } from "@/server/models/Session";
import { UserModel } from "@/server/models/User";
import { UserProfileModel } from "@/server/models/UserProfile";

const ROLES = ["user", "admin"] as const;
type Role = (typeof ROLES)[number];

// Accounts created by the dev seed are invisible to the admin list, so they are untouchable here too.
const REAL_USERS = { passwordPepperVersion: { $ne: "v1-dev" } };

export default async function handler(request: NextApiRequest, response: NextApiResponse) {
  if (!["GET", "PATCH", "DELETE"].includes(request.method || "")) {
    return methodNotAllowed(response, "GET, PATCH, DELETE");
  }

  try {
    assertRequiredEnv();

    const session = await requireAdminApi(request, response);
    if (!session) {
      return;
    }

    const mongoose = await connectToDatabase();

    if (request.method !== "GET") {
      return await mutateUser(request, response, session.user.username, mongoose);
    }

    const users = await UserModel.find({ passwordPepperVersion: { $ne: "v1-dev" } })
      .select("username email role createdAt")
      .sort({ username: 1 })
      .lean();

    return response.status(200).json({
      users: users.map((user) => ({
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })),
    });
  } catch (error) {
    console.error("admin users error", error);
    return response.status(500).json({ error: "Failed to load users." });
  }
}

/**
 * PATCH { username, role } changes a role; DELETE { username } removes the account and everything
 * keyed to it. An admin can do neither to themselves, so there is always someone left to undo a
 * mistake. Puzzles an author wrote stay (they carry the username as plain text).
 */
async function mutateUser(
  request: NextApiRequest,
  response: NextApiResponse,
  actingUsername: string,
  mongoose: Awaited<ReturnType<typeof connectToDatabase>>,
) {
  const body = (request.body ?? {}) as { username?: unknown; role?: unknown };
  const username = typeof body.username === "string" ? body.username.trim() : "";
  if (username === "") {
    return response.status(400).json({ error: "A username is required." });
  }

  const changingRole = request.method === "PATCH";
  if (changingRole && !(ROLES as readonly unknown[]).includes(body.role)) {
    return response.status(400).json({ error: "Role must be 'user' or 'admin'." });
  }

  const target = await UserModel.findOne({ username, ...REAL_USERS }).select("_id username role").lean();
  if (!target) {
    return response.status(404).json({ error: "No such user." });
  }
  if (target.username === actingUsername) {
    return response.status(400).json({
      error: changingRole ? "You can't change your own role." : "You can't delete your own account.",
    });
  }

  if (changingRole) {
    const role = body.role as Role;
    await UserModel.updateOne({ _id: target._id }, { role });
    return response.status(200).json({ username: target.username, role });
  }

  // The account goes last: if anything above fails, the user still exists and the delete can be retried.
  await SessionModel.deleteMany({ userId: target._id });
  await PasswordResetCodeModel.deleteMany({ userId: target._id });
  await UserProfileModel.deleteOne({ userId: target._id });
  await mongoose.connection.collection<{ previewUsers?: string[] }>("authz").updateOne({}, { $pull: { previewUsers: target.username } });
  await UserModel.deleteOne({ _id: target._id });
  return response.status(200).json({ username: target.username });
}
