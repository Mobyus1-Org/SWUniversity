import { describe, it, expect } from "vitest";
import {
  canCreate,
  canDelete,
  canEdit,
  canMoveStatus,
  canView,
  editorSection,
  inReviewQueue,
  isMine,
  normalizeReviewNote,
  puzzleTabsFor,
  showsOnMainTab,
  type PuzzleViewer,
} from "@/server/puzzle/puzzle-permissions";
import { ALL_STATUSES, type PuzzleStatus } from "@/server/puzzle/puzzle-status";

const admin: PuzzleViewer = { level: "admin", userId: "admin1" };
// Any signed-in user can build puzzles; "member" is a plain account, "tester" is on the preview list.
const alice: PuzzleViewer = { level: "public", userId: "alice" };
const tester: PuzzleViewer = { level: "preview", userId: "alice" };
const anon: PuzzleViewer = { level: "public" };

const mine = (status: PuzzleStatus) => ({ status, createdBy: "alice" });
const theirs = (status: PuzzleStatus) => ({ status, createdBy: "bob" });
const legacy = (status: PuzzleStatus) => ({ status });

describe("isMine", () => {
  it("needs a signed-in viewer who made the puzzle", () => {
    expect(isMine(alice, mine("hidden"))).toBe(true);
    expect(isMine(alice, theirs("hidden"))).toBe(false);
    expect(isMine(alice, legacy("hidden"))).toBe(false);
    expect(isMine(anon, { status: "hidden", createdBy: undefined })).toBe(false);
  });
});

describe("canView", () => {
  it("admins see every puzzle", () => {
    for (const s of ALL_STATUSES) expect(canView(admin, theirs(s))).toBe(true);
  });

  it("members see deployed puzzles of anyone", () => {
    expect(canView(alice, theirs("deployed"))).toBe(true);
  });

  it("members see their own puzzle in every status", () => {
    for (const s of ALL_STATUSES) expect(canView(alice, mine(s))).toBe(true);
  });

  it("members never see another member's non-public puzzle", () => {
    for (const s of ["user-hidden", "hidden", "review", "needs-work", "test"] as const) {
      expect(canView(alice, theirs(s))).toBe(false);
    }
  });

  it("members never see legacy (ownerless) non-public puzzles", () => {
    for (const s of ["user-hidden", "hidden", "review", "needs-work", "test"] as const) {
      expect(canView(alice, legacy(s))).toBe(false);
    }
  });

  it("preview users also see test puzzles, but not other people's drafts", () => {
    expect(canView(tester, theirs("test"))).toBe(true);
    expect(canView(tester, theirs("deployed"))).toBe(true);
    for (const s of ["user-hidden", "hidden", "review", "needs-work"] as const) expect(canView(tester, theirs(s))).toBe(false);
  });

  it("signed-out visitors see deployed only", () => {
    for (const s of ALL_STATUSES) expect(canView(anon, theirs(s))).toBe(s === "deployed");
  });
});

describe("showsOnMainTab", () => {
  it("shows a member only what the public sees — their own drafts live on the Editor tab", () => {
    for (const s of ALL_STATUSES) expect(showsOnMainTab(alice, mine(s))).toBe(s === "deployed");
  });
  it("adds test puzzles for preview users", () => {
    expect(showsOnMainTab(tester, theirs("test"))).toBe(true);
    expect(showsOnMainTab(tester, theirs("hidden"))).toBe(false);
  });
  it("shows admins everything except member submissions, which live on the Review tab", () => {
    for (const s of ALL_STATUSES) {
      expect(showsOnMainTab(admin, theirs(s))).toBe(!["user-hidden", "review", "needs-work"].includes(s));
    }
  });
});

describe("canEdit", () => {
  it("admins edit anything, including legacy puzzles", () => {
    for (const s of ALL_STATUSES) {
      expect(canEdit(admin, theirs(s))).toBe(true);
      expect(canEdit(admin, legacy(s))).toBe(true);
    }
  });

  it("owners edit only while user-hidden or needs-work", () => {
    expect(canEdit(alice, mine("user-hidden"))).toBe(true);
    expect(canEdit(alice, mine("hidden"))).toBe(false);
    expect(canEdit(alice, mine("needs-work"))).toBe(true);
    expect(canEdit(alice, mine("review"))).toBe(false);
    expect(canEdit(alice, mine("test"))).toBe(false);
    expect(canEdit(alice, mine("deployed"))).toBe(false);
  });

  it("preview-list owners get no extra rights", () => {
    expect(canEdit(tester, mine("user-hidden"))).toBe(true);
    expect(canEdit(tester, mine("test"))).toBe(false);
  });

  it("nobody edits someone else's or a legacy puzzle", () => {
    for (const s of ALL_STATUSES) {
      expect(canEdit(alice, theirs(s))).toBe(false);
      expect(canEdit(alice, legacy(s))).toBe(false);
    }
  });

  it("signed-out visitors never edit", () => {
    for (const s of ALL_STATUSES) expect(canEdit(anon, mine(s))).toBe(false);
  });
});

describe("canMoveStatus", () => {
  it("admins can move any status to any status", () => {
    for (const from of ALL_STATUSES) {
      for (const to of ALL_STATUSES) expect(canMoveStatus(admin, theirs(from), to)).toBe(true);
    }
  });

  it("owners submit user-hidden and needs-work puzzles to review", () => {
    expect(canMoveStatus(alice, mine("user-hidden"), "review")).toBe(true);
    expect(canMoveStatus(alice, mine("hidden"), "review")).toBe(false);
    expect(canMoveStatus(alice, mine("needs-work"), "review")).toBe(true);
  });

  it("owners can withdraw review back to user-hidden", () => {
    expect(canMoveStatus(alice, mine("review"), "user-hidden")).toBe(true);
  });

  it("owners cannot make any other move on their own puzzle", () => {
    const allowed = new Set(["user-hidden>review", "needs-work>review", "review>user-hidden"]);
    for (const from of ALL_STATUSES) {
      for (const to of ALL_STATUSES) {
        if (allowed.has(`${from}>${to}`)) continue;
        expect(canMoveStatus(alice, mine(from), to), `${from} -> ${to}`).toBe(false);
      }
    }
  });

  it("owners cannot move a puzzle once it is test or deployed", () => {
    for (const from of ["test", "deployed"] as const) {
      for (const to of ALL_STATUSES) expect(canMoveStatus(alice, mine(from), to)).toBe(false);
    }
  });

  it("nobody moves someone else's or a legacy puzzle", () => {
    expect(canMoveStatus(alice, theirs("user-hidden"), "review")).toBe(false);
    expect(canMoveStatus(alice, legacy("user-hidden"), "review")).toBe(false);
  });

  it("signed-out visitors never move status", () => {
    expect(canMoveStatus(anon, mine("user-hidden"), "review")).toBe(false);
  });
});

describe("canDelete", () => {
  it("admins delete any puzzle in any status, including legacy ones", () => {
    for (const s of ALL_STATUSES) {
      expect(canDelete(admin, theirs(s))).toBe(true);
      expect(canDelete(admin, legacy(s))).toBe(true);
    }
  });

  it("owners delete their own in-progress puzzles (user-hidden, needs-work)", () => {
    expect(canDelete(alice, mine("user-hidden"))).toBe(true);
    expect(canDelete(alice, mine("needs-work"))).toBe(true);
  });

  it("owners cannot delete their own puzzle once submitted or past review", () => {
    for (const s of ["review", "test", "deployed"] as const) expect(canDelete(alice, mine(s))).toBe(false);
  });

  it("nobody deletes someone else's or a legacy puzzle", () => {
    for (const s of ALL_STATUSES) {
      expect(canDelete(alice, theirs(s))).toBe(false);
      expect(canDelete(alice, legacy(s))).toBe(false);
    }
  });

  it("signed-out visitors never delete", () => {
    for (const s of ALL_STATUSES) expect(canDelete(anon, mine(s))).toBe(false);
  });

  it("deleting is exactly as widely allowed as editing", () => {
    for (const s of ALL_STATUSES) expect(canDelete(alice, mine(s))).toBe(canEdit(alice, mine(s)));
  });
});

describe("canCreate", () => {
  it("any signed-in user may create", () => {
    expect(canCreate(admin)).toBe(true);
    expect(canCreate(alice)).toBe(true);
    expect(canCreate(tester)).toBe(true);
  });
  it("signed-out visitors may not", () => {
    expect(canCreate(anon)).toBe(false);
  });
});

describe("tabs", () => {
  it("signed-out visitors get none", () => {
    expect(puzzleTabsFor(anon)).toEqual([]);
  });
  it("members get Puzzles and Editor", () => {
    expect(puzzleTabsFor(alice)).toEqual(["puzzles", "editor"]);
    expect(puzzleTabsFor(tester)).toEqual(["puzzles", "editor"]);
  });
  it("admins also get the Review queue", () => {
    expect(puzzleTabsFor(admin)).toEqual(["puzzles", "review", "editor"]);
  });
});

describe("review queue (admins)", () => {
  it("queues member submissions (user-hidden, review, needs-work) and nothing else", () => {
    for (const s of ["user-hidden", "review", "needs-work"] as const) expect(inReviewQueue(admin, theirs(s))).toBe(true);
    for (const s of ["hidden", "test", "deployed"] as const) expect(inReviewQueue(admin, theirs(s))).toBe(false);
  });
  it("members have no queue", () => {
    expect(inReviewQueue(alice, mine("review"))).toBe(false);
  });
});

describe("editorSection", () => {
  it("puts the owner's puzzles in 'mine', except those in review", () => {
    for (const s of ALL_STATUSES) expect(editorSection(alice, mine(s))).toBe(s === "review" ? "in-review" : "mine");
  });
  it("leaves other people's and legacy puzzles out", () => {
    for (const s of ALL_STATUSES) {
      expect(editorSection(alice, theirs(s))).toBeNull();
      expect(editorSection(alice, legacy(s))).toBeNull();
    }
  });
  it("applies to admins' own puzzles too, but not to everyone else's", () => {
    expect(editorSection(admin, { status: "hidden", createdBy: "admin1" })).toBe("mine");
    expect(editorSection(admin, theirs("hidden"))).toBeNull();
  });
});

describe("normalizeReviewNote", () => {
  it("trims and keeps real notes", () => {
    expect(normalizeReviewNote("  fix the HP  ")).toBe("fix the HP");
  });
  it("treats blank and non-string input as no note", () => {
    expect(normalizeReviewNote("   ")).toBe("");
    expect(normalizeReviewNote(undefined)).toBe("");
    expect(normalizeReviewNote(42)).toBe("");
  });
  it("caps the length", () => {
    expect(normalizeReviewNote("x".repeat(5000)).length).toBe(1000);
  });
});
