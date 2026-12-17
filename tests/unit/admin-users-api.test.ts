import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextApiRequest, NextApiResponse } from "next";

// /api/admin/users: GET lists, PATCH changes a role, DELETE removes an account and everything that
// hangs off it. The guard rails matter most: an admin must not be able to lock the site out of
// admin by demoting or deleting themselves.

const mocks = vi.hoisted(() => ({
  session: null as null | { sessionId: string; user: { id: string; username: string; email: string; role: string } },
  found: null as null | { _id: string; username: string; role: string },
  userFindOne: vi.fn(),
  userUpdateOne: vi.fn(),
  userDeleteOne: vi.fn(),
  sessionDeleteMany: vi.fn(),
  resetDeleteMany: vi.fn(),
  profileDeleteOne: vi.fn(),
  authzUpdateOne: vi.fn(),
}));

vi.mock("@/server/auth/session", () => ({ getSessionFromRequest: async () => mocks.session }));
vi.mock("@/server/env", () => ({ assertRequiredEnv: () => undefined }));
vi.mock("@/server/db", () => ({
  connectToDatabase: async () => ({ connection: { collection: () => ({ updateOne: mocks.authzUpdateOne }) } }),
}));
vi.mock("@/server/models/User", () => ({
  UserModel: {
    findOne: (...args: unknown[]) => {
      mocks.userFindOne(...args);
      return { select: () => ({ lean: async () => mocks.found }) };
    },
    updateOne: mocks.userUpdateOne,
    deleteOne: mocks.userDeleteOne,
    find: () => ({ select: () => ({ sort: () => ({ lean: async () => [] }) }) }),
  },
}));
vi.mock("@/server/models/Session", () => ({ SessionModel: { deleteMany: mocks.sessionDeleteMany } }));
vi.mock("@/server/models/PasswordResetCode", () => ({ PasswordResetCodeModel: { deleteMany: mocks.resetDeleteMany } }));
vi.mock("@/server/models/UserProfile", () => ({ UserProfileModel: { deleteOne: mocks.profileDeleteOne } }));

import handler from "../../pages/api/admin/users";

const admin = { sessionId: "s1", user: { id: "id-root", username: "root", email: "r@x.io", role: "admin" } };
const regular = { sessionId: "s2", user: { id: "id-bob", username: "bob", email: "b@x.io", role: "user" } };

function call(req: Partial<NextApiRequest>) {
  const out: { status: number; body: unknown } = { status: 0, body: undefined };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.body = body; return res; },
    setHeader() { return res; },
    end() { return res; },
  } as unknown as NextApiResponse;
  return Promise.resolve(handler({ query: {}, headers: {}, ...req } as NextApiRequest, res)).then(() => out);
}

beforeEach(() => {
  mocks.session = admin;
  mocks.found = { _id: "id-alice", username: "alice", role: "user" };
  for (const fn of [mocks.userFindOne, mocks.userUpdateOne, mocks.userDeleteOne, mocks.sessionDeleteMany, mocks.resetDeleteMany, mocks.profileDeleteOne, mocks.authzUpdateOne]) {
    fn.mockReset();
  }
});

describe("PATCH /api/admin/users — change a role", () => {
  const patch = (body: unknown) => call({ method: "PATCH", body } as Partial<NextApiRequest>);

  it("promotes a user", async () => {
    const res = await patch({ username: "alice", role: "admin" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ username: "alice", role: "admin" });
    expect(mocks.userUpdateOne).toHaveBeenCalledWith({ _id: "id-alice" }, { role: "admin" });
  });

  it("demotes another admin", async () => {
    mocks.found = { _id: "id-carol", username: "carol", role: "admin" };
    const res = await patch({ username: "carol", role: "user" });
    expect(res.status).toBe(200);
    expect(mocks.userUpdateOne).toHaveBeenCalledWith({ _id: "id-carol" }, { role: "user" });
  });

  it("refuses to change your own role", async () => {
    mocks.found = { _id: "id-root", username: "root", role: "admin" };
    const res = await patch({ username: "root", role: "user" });
    expect(res.status).toBe(400);
    expect(mocks.userUpdateOne).not.toHaveBeenCalled();
  });

  it("rejects an unknown role", async () => {
    const res = await patch({ username: "alice", role: "superuser" });
    expect(res.status).toBe(400);
    expect(mocks.userUpdateOne).not.toHaveBeenCalled();
  });

  it("404s for a user that doesn't exist", async () => {
    mocks.found = null;
    const res = await patch({ username: "ghost", role: "admin" });
    expect(res.status).toBe(404);
  });

  it("is admin-only", async () => {
    mocks.session = regular;
    expect((await patch({ username: "alice", role: "admin" })).status).toBe(403);
    mocks.session = null;
    expect((await patch({ username: "alice", role: "admin" })).status).toBe(401);
    expect(mocks.userUpdateOne).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/admin/users — remove an account", () => {
  const del = (body: unknown) => call({ method: "DELETE", body } as Partial<NextApiRequest>);

  it("removes the user, their sessions, reset codes, profile and preview access", async () => {
    const res = await del({ username: "alice" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ username: "alice" });
    expect(mocks.sessionDeleteMany).toHaveBeenCalledWith({ userId: "id-alice" });
    expect(mocks.resetDeleteMany).toHaveBeenCalledWith({ userId: "id-alice" });
    expect(mocks.profileDeleteOne).toHaveBeenCalledWith({ userId: "id-alice" });
    expect(mocks.authzUpdateOne).toHaveBeenCalledWith({}, { $pull: { previewUsers: "alice" } });
    expect(mocks.userDeleteOne).toHaveBeenCalledWith({ _id: "id-alice" });
  });

  it("deletes the account last, so a failure part-way leaves it retryable", async () => {
    const order: string[] = [];
    mocks.sessionDeleteMany.mockImplementation(async () => { order.push("sessions"); });
    mocks.profileDeleteOne.mockImplementation(async () => { order.push("profile"); });
    mocks.userDeleteOne.mockImplementation(async () => { order.push("user"); });
    await del({ username: "alice" });
    expect(order[order.length - 1]).toBe("user");
  });

  it("refuses to delete yourself", async () => {
    mocks.found = { _id: "id-root", username: "root", role: "admin" };
    const res = await del({ username: "root" });
    expect(res.status).toBe(400);
    expect(mocks.userDeleteOne).not.toHaveBeenCalled();
  });

  it("404s for a user that doesn't exist", async () => {
    mocks.found = null;
    const res = await del({ username: "ghost" });
    expect(res.status).toBe(404);
    expect(mocks.userDeleteOne).not.toHaveBeenCalled();
  });

  it("requires a username", async () => {
    expect((await del({})).status).toBe(400);
  });

  it("is admin-only", async () => {
    mocks.session = regular;
    expect((await del({ username: "alice" })).status).toBe(403);
    expect(mocks.userDeleteOne).not.toHaveBeenCalled();
  });
});

describe("methods", () => {
  it("still rejects others", async () => {
    expect((await call({ method: "PUT" })).status).toBe(405);
  });
});
