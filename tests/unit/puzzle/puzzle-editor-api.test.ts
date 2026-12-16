import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextApiRequest, NextApiResponse } from "next";

// API-level coverage of the puzzle editor pipeline: the permission matrix is unit-tested on its own
// (puzzle-permissions.test.ts); this proves each endpoint actually asks it.

const mocks = vi.hoisted(() => ({
  atCap: false,
  session: null as null | { sessionId: string; user: { id: string; username: string; email: string; role: string } },
  repo: {
    find: vi.fn(),
    list: vi.fn(),
    load: vi.fn(),
    save: vi.fn(),
    setStatus: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/server/auth/session", () => ({
  getSessionFromRequest: async () => mocks.session,
}));
vi.mock("@/server/auth/puzzle-access", async () => {
  const actual = await vi.importActual<typeof import("@/server/auth/puzzle-access")>("@/server/auth/puzzle-access");
  return { ...actual, isPreviewUser: async () => false };
});
vi.mock("@/server/puzzle/adapters/mongodb-puzzle-repository", () => ({
  MongoDBPuzzleRepository: class {
    find = mocks.repo.find;
    list = mocks.repo.list;
    load = mocks.repo.load;
    save = mocks.repo.save;
    setStatus = mocks.repo.setStatus;
    delete = mocks.repo.delete;
  },
}));
vi.mock("@/server/puzzle/puzzle-cap", () => ({ isAtPuzzleCap: async () => mocks.atCap }));
vi.mock("@/server/puzzle/adapters/puzzle-runtime", () => ({ hydratePuzzleGame: () => ({}) }));
vi.mock("@/util/puzzle-win-condition", async () => {
  const actual = await vi.importActual<typeof import("@/util/puzzle-win-condition")>("@/util/puzzle-win-condition");
  return { ...actual, winConditionSetupError: () => null };
});

import indexHandler from "../../../pages/api/puzzles/index";
import statusHandler from "../../../pages/api/puzzles/status";

const alice = { sessionId: "s1", user: { id: "alice", username: "alice", email: "a@x.io", role: "user" } };
const admin = { sessionId: "s2", user: { id: "root", username: "root", email: "r@x.io", role: "admin" } };

function call(handler: (req: NextApiRequest, res: NextApiResponse) => unknown, req: Partial<NextApiRequest>) {
  const out: { status: number; body: unknown } = { status: 0, body: undefined };
  const res = {
    status(code: number) { out.status = code; return res; },
    json(body: unknown) { out.body = body; return res; },
    setHeader() { return res; },
    end() { return res; },
  } as unknown as NextApiResponse;
  return Promise.resolve(handler({ query: {}, headers: {}, ...req } as NextApiRequest, res)).then(() => out);
}

const saved = { id: "p1", name: "P", status: "review", reviewNote: "", createdBy: "alice" };

beforeEach(() => {
  mocks.session = null;
  mocks.atCap = false;
  for (const fn of Object.values(mocks.repo)) fn.mockReset();
  mocks.repo.setStatus.mockResolvedValue(saved);
  mocks.repo.save.mockResolvedValue({ id: "new" });
});

describe("POST /api/puzzles/status", () => {
  const post = (body: object) => call(statusHandler, { method: "POST", body } as Partial<NextApiRequest>);

  it("rejects anonymous callers", async () => {
    expect((await post({ id: "p1", status: "review" })).status).toBe(401);
  });

  it("lets an owner submit their own user-hidden puzzle", async () => {
    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "user-hidden", createdBy: "alice" });
    expect((await post({ id: "p1", status: "review" })).status).toBe(200);
    expect(mocks.repo.setStatus).toHaveBeenCalledWith("p1", "review", "");
  });

  it("refuses an owner moving a deployed puzzle", async () => {
    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "deployed", createdBy: "alice" });
    expect((await post({ id: "p1", status: "hidden" })).status).toBe(403);
    expect(mocks.repo.setStatus).not.toHaveBeenCalled();
  });

  it("refuses an owner publishing their own puzzle", async () => {
    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "user-hidden", createdBy: "alice" });
    expect((await post({ id: "p1", status: "deployed" })).status).toBe(403);
    expect((await post({ id: "p1", status: "test" })).status).toBe(403);
  });

  it("answers 404 for another member's hidden puzzle so it does not leak", async () => {
    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "hidden", createdBy: "bob" });
    expect((await post({ id: "p1", status: "review" })).status).toBe(404);
  });

  it("stores the admin's reviewer note on needs-work", async () => {
    mocks.session = admin;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "review", createdBy: "alice" });
    expect((await post({ id: "p1", status: "needs-work", reviewNote: "  fix HP  " })).status).toBe(200);
    expect(mocks.repo.setStatus).toHaveBeenCalledWith("p1", "needs-work", "fix HP");
  });

  it("drops a note sent with any other status, and from non-admins", async () => {
    mocks.session = admin;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "review", createdBy: "alice" });
    await post({ id: "p1", status: "test", reviewNote: "nope" });
    expect(mocks.repo.setStatus).toHaveBeenLastCalledWith("p1", "test", "");

    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "user-hidden", createdBy: "alice" });
    await post({ id: "p1", status: "review", reviewNote: "sneaky" });
    expect(mocks.repo.setStatus).toHaveBeenLastCalledWith("p1", "review", "");
  });

  it("validates input", async () => {
    mocks.session = admin;
    expect((await post({ id: "p1", status: "bogus" })).status).toBe(400);
    expect((await post({ status: "test" })).status).toBe(400);
  });
});

describe("POST /api/puzzles (save)", () => {
  const post = (puzzle: object) => call(indexHandler, { method: "POST", body: { initialGamestate: {}, ...puzzle } } as Partial<NextApiRequest>);

  it("rejects anonymous callers", async () => {
    expect((await post({ name: "x" })).status).toBe(401);
  });

  it("lets an owner create, stamping them as the owner", async () => {
    mocks.session = alice;
    expect((await post({ name: "x" })).status).toBe(200);
    expect(mocks.repo.save).toHaveBeenCalledWith(expect.objectContaining({ name: "x" }), "alice", "user-hidden");
  });

  it("lets an owner edit their own user-hidden or needs-work puzzle", async () => {
    mocks.session = alice;
    for (const status of ["user-hidden", "needs-work"]) {
      mocks.repo.find.mockResolvedValue({ id: "p1", status, createdBy: "alice" });
      expect((await post({ id: "p1" })).status).toBe(200);
    }
  });

  it("ignores an image from a non-admin, so an Admin-set image survives their edits", async () => {
    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "user-hidden", createdBy: "alice" });
    expect((await post({ id: "p1", assetPath: "puzzles/hacked.png" })).status).toBe(200);
    expect(mocks.repo.save.mock.calls[0][0].assetPath).toBeUndefined();
  });

  it("lets an Admin set the image", async () => {
    mocks.session = admin;
    expect((await post({ name: "x", assetPath: "puzzles/ok.png" })).status).toBe(200);
    expect(mocks.repo.save.mock.calls[0][0].assetPath).toBe("puzzles/ok.png");
  });

  it("refuses edits once the puzzle is in review, test or deployed", async () => {
    mocks.session = alice;
    for (const status of ["review", "test", "deployed"]) {
      mocks.repo.find.mockResolvedValue({ id: "p1", status, createdBy: "alice" });
      expect((await post({ id: "p1" })).status).toBe(403);
    }
    expect(mocks.repo.save).not.toHaveBeenCalled();
  });

  it("refuses edits to another member's or a legacy puzzle", async () => {
    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "deployed", createdBy: "bob" });
    expect((await post({ id: "p1" })).status).toBe(403);
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "hidden", createdBy: "bob" });
    expect((await post({ id: "p1" })).status).toBe(404);
    expect(mocks.repo.save).not.toHaveBeenCalled();
  });

  it("blocks creating a new puzzle at the cap, with a message that does not reveal the number", async () => {
    mocks.session = alice;
    mocks.atCap = true;
    const res = await post({ name: "x" });
    expect(res.status).toBe(403);
    expect((res.body as { error: string }).error).toMatch(/delete an existing one/i);
    expect((res.body as { error: string }).error).not.toMatch(/\d/);
    expect(mocks.repo.save).not.toHaveBeenCalled();
  });

  it("never blocks editing an existing puzzle, even at the cap", async () => {
    mocks.session = alice;
    mocks.atCap = true;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "user-hidden", createdBy: "alice" });
    expect((await post({ id: "p1" })).status).toBe(200);
  });

  it("exempts admins from the cap", async () => {
    mocks.session = admin;
    mocks.atCap = true;
    expect((await post({ name: "x" })).status).toBe(200);
  });

  it("lets an admin edit anything", async () => {
    mocks.session = admin;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "deployed" });
    expect((await post({ id: "p1" })).status).toBe(200);
  });
});

describe("DELETE /api/puzzles?id=", () => {
  const del = (id?: string) => call(indexHandler, { method: "DELETE", query: id ? { id } : {} } as Partial<NextApiRequest>);

  it("rejects anonymous callers", async () => {
    expect((await del("p1")).status).toBe(401);
    expect(mocks.repo.delete).not.toHaveBeenCalled();
  });

  it("needs an id", async () => {
    mocks.session = admin;
    expect((await del()).status).toBe(400);
  });

  it("lets an admin delete a deployed puzzle", async () => {
    mocks.session = admin;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "deployed", createdBy: "alice" });
    expect((await del("p1")).status).toBe(200);
    expect(mocks.repo.delete).toHaveBeenCalledWith("p1");
  });

  it("lets an owner delete their own in-progress puzzle", async () => {
    mocks.session = alice;
    for (const status of ["user-hidden", "needs-work"]) {
      mocks.repo.find.mockResolvedValue({ id: "p1", status, createdBy: "alice" });
      expect((await del("p1")).status).toBe(200);
    }
    expect(mocks.repo.delete).toHaveBeenCalledTimes(2);
  });

  it("refuses an owner deleting their own puzzle in review, test or deployed", async () => {
    mocks.session = alice;
    for (const status of ["review", "test", "deployed"]) {
      mocks.repo.find.mockResolvedValue({ id: "p1", status, createdBy: "alice" });
      expect((await del("p1")).status).toBe(403);
    }
    expect(mocks.repo.delete).not.toHaveBeenCalled();
  });

  it("refuses a visible deployed puzzle owned by someone else, and 404s an invisible one", async () => {
    mocks.session = alice;
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "deployed", createdBy: "bob" });
    expect((await del("p1")).status).toBe(403);
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "hidden", createdBy: "bob" });
    expect((await del("p1")).status).toBe(404);
    expect(mocks.repo.delete).not.toHaveBeenCalled();
  });

  it("404s a missing puzzle", async () => {
    mocks.session = admin;
    mocks.repo.find.mockResolvedValue(null);
    expect((await del("nope")).status).toBe(404);
  });
});

describe("GET /api/puzzles?id= (load by id)", () => {
  const get = (id: string) => call(indexHandler, { method: "GET", query: { id } } as Partial<NextApiRequest>);

  it("404s a puzzle the viewer may not see, without loading it", async () => {
    mocks.repo.find.mockResolvedValue({ id: "p1", status: "user-hidden", createdBy: "alice" });
    expect((await get("p1")).status).toBe(404);
    mocks.session = { sessionId: "s", user: { id: "bob", username: "bob", email: "b@x.io", role: "user" } };
    expect((await get("p1")).status).toBe(404);
    expect(mocks.repo.load).not.toHaveBeenCalled();
  });

  it("404s a missing puzzle", async () => {
    mocks.repo.find.mockResolvedValue(null);
    expect((await get("nope")).status).toBe(404);
  });
});

describe("GET /api/puzzles (list)", () => {
  const listOf = async () => (await call(indexHandler, { method: "GET" } as Partial<NextApiRequest>)).body as {
    puzzles: Array<{ id: string; createdBy?: string }>;
    atPuzzleCap?: boolean;
  };
  const sample = [
    { id: "a", status: "user-hidden", createdBy: "alice" },
    { id: "b", status: "deployed", createdBy: "bob" },
    { id: "c", status: "deployed" },
  ];

  it("shows a member only their own owner ids", async () => {
    mocks.session = alice;
    mocks.repo.list.mockResolvedValue(sample);
    const body = await listOf();
    expect(body.puzzles.map((p) => [p.id, p.createdBy])).toEqual([["a", "alice"], ["b", undefined], ["c", undefined]]);
  });

  it("strips every owner id for signed-out visitors", async () => {
    mocks.repo.list.mockResolvedValue(sample);
    expect((await listOf()).puzzles.every((p) => p.createdBy === undefined)).toBe(true);
  });

  it("keeps owner ids for admins", async () => {
    mocks.session = admin;
    mocks.repo.list.mockResolvedValue(sample);
    expect((await listOf()).puzzles.map((p) => p.createdBy)).toEqual(["alice", "bob", undefined]);
  });

  it("tells a member they are at the cap, without sending the limit; admins never are", async () => {
    mocks.repo.list.mockResolvedValue([]);
    mocks.atCap = true;
    mocks.session = alice;
    expect((await listOf()).atPuzzleCap).toBe(true);
    mocks.session = admin;
    expect((await listOf()).atPuzzleCap).toBe(false);
  });

  it("hands the repository the viewer, owner id included", async () => {
    mocks.session = alice;
    mocks.repo.list.mockResolvedValue([]);
    await call(indexHandler, { method: "GET" } as Partial<NextApiRequest>);
    expect(mocks.repo.list).toHaveBeenCalledWith({ level: "public", userId: "alice" });
  });
});
