import React from "react";
import { globalBackgroundStyle } from "@/util/style-const";
import { puzzleImageSrc, DEFAULT_PUZZLE_IMAGE } from "@/util/puzzle-image";
import type { RawPuzzleGameState } from "@/server/puzzle/adapters/puzzle-runtime";
import { reviewTabFilterOptions, statusFilterOptionsFor } from "@/server/puzzle/puzzle-status";
import type { PuzzleStatus, PuzzleAccessLevel, PuzzleStatusFilter } from "@/server/puzzle/puzzle-status";
import { canDelete, canEdit, canMoveStatus, editorSection, inReviewQueue, puzzleTabsFor, showsOnMainTab } from "@/server/puzzle/puzzle-permissions";
import type { PuzzleTab, PuzzleViewer } from "@/server/puzzle/puzzle-permissions";
import { asWinCondition, PUZZLE_WIN_CONDITIONS, WIN_CONDITION_INFO } from "@/util/puzzle-win-condition";
import { PUZZLE_CAP_MESSAGE } from "@/util/puzzle-cap";
import { WinConditionChip } from "@/components/Shared/WinConditionChip";
import type { PuzzleWinCondition } from "@/util/puzzle-win-condition";

type PuzzleEntry = { id: string; name: string; description: string; infoText: string; difficulty: number; author: string; inspiredBy?: string; intendedSolution: string[]; hints: string[]; alternateFailExplanation?: string; solutionComment?: string; winCondition?: PuzzleWinCondition; status: PuzzleStatus; createdBy?: string; reviewNote?: string; assetPath?: string; initialGamestate: RawPuzzleGameState };

type Props = {
  onPuzzleLoaded: (id: string, meta: PuzzleEntry) => void;
  onEditPuzzle?: (entry: PuzzleEntry) => void;
  isAdmin?: boolean;
  /** Drives which status-filter buttons appear. Admins get every status; preview users get a
   *  two-way All/Testing toggle so they can find what is still under test. */
  accessLevel?: PuzzleAccessLevel;
  solvedPuzzleIds?: string[];
  /** The signed-in user's id; lets members recognise their own puzzles. */
  viewerId?: string | null;
  /** Adds the "Create new puzzle" button to the Editor tab. Omit for viewers who cannot build. */
  onCreatePuzzle?: () => void;
  /** Controlled tab, so the page can keep it while a puzzle is open (closing a play-test returns to Editor). */
  tab?: PuzzleTab;
  onTabChange?: (tab: PuzzleTab) => void;
  /** Bump to force a re-fetch of the puzzle list (e.g. after a save/edit). */
  refreshSignal?: number;
};

function DifficultyDots({ value, max = 5 }: { value: number; max?: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => {
        const isFull = value - i >= 1;
        return (
          <span key={i} className="relative inline-block h-3 w-3 rounded-full bg-white/20 overflow-hidden">
            {isFull && <span className="absolute inset-0 bg-primary" />}
          </span>
        );
      })}
    </span>
  );
}

const STATUS_FILTER_LABEL: Record<PuzzleStatusFilter, string> = {
  all: "All",
  "user-hidden": "User Hidden",
  hidden: "Hidden",
  review: "Review",
  "needs-work": "Needs Work",
  test: "Test",
  deployed: "Deployed",
};

type SortKey = "title" | "difficulty";
type SortDir = "asc" | "desc";
type SolvedFilter = "all" | "solved" | "unsolved";
type ModeFilter = "all" | PuzzleWinCondition;
// Filter the list by visibility status. Which options are offered depends on access level.

const DIFFICULTIES = [1, 2, 3, 4, 5] as const;

// Tutorial puzzle pinned to the top of the Difficulty-sorted list (matched by exact title).
// Only reorders puzzles already visible, so it disappears when its difficulty tier is filtered out.
const PINNED_TUTORIAL_TITLE = "We Have to Start Somewhere";

/**
 * Difficulty filter: one toggle per tier, so non-contiguous picks like "1 and 3" are possible.
 *
 * This replaced a two-thumb range slider. Both thumbs shared one track, and the max thumb — being
 * painted on top — captured every drag; once min and max met at 5 the only draggable thumb was one
 * that refused to go below min, leaving the filter stuck.
 *
 * Nothing selected is the default and means "not filtering by difficulty": every puzzle shows and
 * no button is lit. So picking a single tier is one click, and the lit buttons always read as
 * exactly the tiers being filtered to.
 */
function DifficultyFilter({ selected, onToggle }: { selected: Set<number>; onToggle: (value: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-2xs font-medium uppercase tracking-wider text-white/40">Diff</span>
      <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5 text-xs">
        {DIFFICULTIES.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={selected.has(d)}
            aria-label={`Difficulty ${d}`}
            onClick={() => onToggle(d)}
            className={`rounded px-2 py-0.5 font-medium tabular-nums transition-colors ${selected.has(d) ? "bg-white/15 text-white" : "text-white/50 hover:text-white/80"}`}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Editor tab body: the viewer's own puzzles, then the ones currently with an Admin. Clicking a card
 * plays it, which is how you test a puzzle now that the builder has no Test button.
 */
function EditorBody({ mine, inReview, hasAny, renderCard }: {
  mine: PuzzleEntry[];
  inReview: PuzzleEntry[];
  hasAny: boolean;
  renderCard: (entry: PuzzleEntry) => React.ReactNode;
}) {
  if (!hasAny) {
    return <p className="text-sm opacity-60">You haven&apos;t made any puzzles yet. Use “Create new puzzle” to build one.</p>;
  }
  if (mine.length === 0 && inReview.length === 0) {
    return <p className="text-sm opacity-60">No puzzles match these filters.</p>;
  }
  return (
    <div className="h-7/8 space-y-5 overflow-y-auto pr-1">
      <p className="text-2xs text-white/40">Save a puzzle, then click it to play-test it. Submit it for review when it&apos;s ready.</p>
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-white/60">My Puzzles ({mine.length})</h3>
        {mine.length > 0 ? <ul className="space-y-2">{mine.map(renderCard)}</ul> : <p className="text-sm opacity-60">Nothing here right now.</p>}
      </section>
      <section className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-white/60">In Review ({inReview.length})</h3>
        {inReview.length > 0 ? <ul className="space-y-2">{inReview.map(renderCard)}</ul> : <p className="text-sm opacity-60">Nothing is waiting on an Admin.</p>}
      </section>
    </div>
  );
}

export function LoadPuzzlePanel(props: Props) {
  const { onPuzzleLoaded, onEditPuzzle, isAdmin = false, accessLevel = "public", solvedPuzzleIds = [], viewerId = null, onCreatePuzzle, tab: controlledTab, onTabChange, refreshSignal } = props;
  const viewer: PuzzleViewer = { level: accessLevel, userId: viewerId ?? undefined };
  // Admins: Puzzles | Review | Editor. Signed-in members: Puzzles | Editor. Visitors: no tabs.
  const tabs = puzzleTabsFor(viewer);
  const showTabs = tabs.length > 0;
  const [localTab, setLocalTab] = React.useState<PuzzleTab>("puzzles");
  const chosenTab = controlledTab ?? localTab;
  const setTab = (t: PuzzleTab) => { setLocalTab(t); onTabChange?.(t); };
  const tab: PuzzleTab = tabs.includes(chosenTab) ? chosenTab : "puzzles";
  const onReviewTab = tab === "review";
  const onEditorTab = tab === "editor";
  // Puzzles slices by the statuses it shows; Review slices the member-submission statuses. Editor is
  // a fixed scope (your own puzzles), so a status filter would only get in the way.
  const statusOptions = tab === "puzzles" ? statusFilterOptionsFor(accessLevel) : onReviewTab ? reviewTabFilterOptions() : [];
  // Admin picked Needs Work and is writing the optional note before it is saved.
  // Puzzle id awaiting a "really delete?" confirmation. Deletion is permanent.
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [noteDraft, setNoteDraft] = React.useState<{ id: string; text: string } | null>(null);
  const [puzzles, setPuzzles] = React.useState<PuzzleEntry[]>([]);
  // The server says only whether the viewer may create more; the limit itself is never sent.
  const [atPuzzleCap, setAtPuzzleCap] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [sortKey, setSortKey] = React.useState<SortKey>("difficulty");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");
  const [solvedFilter, setSolvedFilter] = React.useState<SolvedFilter>("all");
  const [statusFilter, setStatusFilter] = React.useState<PuzzleStatusFilter>("all");
  // The two tabs offer different status buttons, so a pick on one must not carry over to the other.
  React.useEffect(() => { setStatusFilter("all"); }, [tab]);
  const [modeFilter, setModeFilter] = React.useState<ModeFilter>("all");
  // Empty = no difficulty filtering (every tier shows). See DifficultyFilter.
  const [diffSelected, setDiffSelected] = React.useState<Set<number>>(() => new Set());

  const toggleDifficulty = React.useCallback((value: number) => {
    setDiffSelected((prev) => {
      const next = new Set(prev);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }, []);

  // Mobile: touch-and-hold a card to open a full-size preview of its image.
  const [previewSrc, setPreviewSrc] = React.useState<string | null>(null);
  const longPressTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set once the hold fires, so the touch-release's synthetic click doesn't also load the puzzle.
  const longPressFired = React.useRef(false);

  const clearLongPress = React.useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  const startLongPress = React.useCallback((src: string) => {
    longPressFired.current = false;
    clearLongPress();
    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      setPreviewSrc(src);
    }, 450);
  }, [clearLongPress]);

  React.useEffect(() => clearLongPress, [clearLongPress]);

  const fetchList = React.useCallback(() => {
    setLoading(true);
    setError(null);
    fetch("/api/puzzles")
      .then((r) => r.json())
      .then((data: { puzzles: PuzzleEntry[]; atPuzzleCap?: boolean }) => {
        setPuzzles(data.puzzles);
        setAtPuzzleCap(Boolean(data.atPuzzleCap));
      })
      .catch(() => setError("Failed to list puzzles."))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => { fetchList(); }, [fetchList, refreshSignal]);

  async function setPuzzleStatus(id: string, status: PuzzleStatus, reviewNote?: string) {
    try {
      setLoading(true);
      const res = await fetch("/api/puzzles/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, reviewNote }),
      });
      if (!res.ok) throw new Error("Failed");
      setNoteDraft(null);
      await fetchList();
    } catch (err) {
      setError("Failed to update puzzle status.");
    } finally {
      setLoading(false);
    }
  }

  async function deletePuzzle(id: string) {
    try {
      setLoading(true);
      const res = await fetch(`/api/puzzles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      setConfirmDeleteId(null);
      await fetchList();
    } catch {
      setError("Failed to delete puzzle.");
    } finally {
      setLoading(false);
    }
  }

  function handleLoad(entry: PuzzleEntry) {
    onPuzzleLoaded(entry.id, entry);
  }

  function handleSortClick(key: SortKey) {
    if (sortKey === key) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const filteredPuzzles = puzzles.filter((p) => {
    if (tab === "puzzles" && !showsOnMainTab(viewer, p)) return false;
    if (onReviewTab && !inReviewQueue(viewer, p)) return false;
    if (onEditorTab && editorSection(viewer, p) === null) return false;
    const isSolved = solvedPuzzleIds.includes(p.id);
    if (solvedFilter === "solved" && !isSolved) return false;
    if (solvedFilter === "unsolved" && isSolved) return false;
    // Status filter; a viewer with no status options can never move it off "all".
    if (statusOptions.length > 0 && statusFilter !== "all" && p.status !== statusFilter) return false;
    if (diffSelected.size > 0 && !diffSelected.has(p.difficulty)) return false;
    if (modeFilter !== "all" && asWinCondition(p.winCondition) !== modeFilter) return false;
    return true;
  });

  const sortedPuzzles = [...filteredPuzzles].sort((a, b) => {
    const mul = sortDir === "asc" ? 1 : -1;
    if (sortKey === "title") return mul * a.name.localeCompare(b.name);
    // Difficulty sort: the tutorial puzzle is pinned to the very top (either direction);
    // then by difficulty (respecting the chosen direction); ties break by Title ascending.
    // The pin only reorders the already-filtered list, so hiding its difficulty tier removes it.
    const aPin = a.name === PINNED_TUTORIAL_TITLE ? 0 : 1;
    const bPin = b.name === PINNED_TUTORIAL_TITLE ? 0 : 1;
    if (aPin !== bPin) return aPin - bPin;
    return mul * (a.difficulty - b.difficulty) || a.name.localeCompare(b.name);
  });

  // Badge: Admins see how many puzzles await their decision (status Review; drafts and sent-back
  // puzzles are not waiting on them); members see how many of their own were sent back with Needs Work.
  const tabAttention: Partial<Record<PuzzleTab, number>> = {
    review: puzzles.filter((p) => inReviewQueue(viewer, p) && p.status === "review").length,
    editor: puzzles.filter((p) => editorSection(viewer, p) !== null && p.status === "needs-work").length,
  };

  const sortLabel = (key: SortKey) => {
    if (sortKey !== key) return key === "title" ? "Title" : "Difficulty";
    return `${key === "title" ? "Title" : "Difficulty"} ${sortDir === "asc" ? "↑" : "↓"}`;
  };

  const renderPuzzleCard = (entry: PuzzleEntry) => {
            const { id, name, description, difficulty } = entry;
            const renderImg = (cls: string) => (
              <img
                src={puzzleImageSrc(entry.assetPath)}
                alt=""
                draggable={false}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.src.endsWith(DEFAULT_PUZZLE_IMAGE)) img.src = `/assets/${DEFAULT_PUZZLE_IMAGE}`;
                }}
                // pointer-events-none reroutes the long-press to the <li> (a div has no iOS image
                // callout menu); the -webkit-* rules kill the "Save to Photos"/save-image gesture.
                className={`${cls} pointer-events-none select-none [-webkit-touch-callout:none] [-webkit-user-select:none]`}
              />
            );
            const solvedChip = solvedPuzzleIds.includes(id) ? (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-3xs font-semibold text-emerald-300">
                ✓ Solved
              </span>
            ) : null;
            // Deployed puzzles carry no badge; only Test puzzles get a neutral "Testing" marker so
            // preview users can tell them apart from live puzzles. (Regular users never receive
            // Test puzzles, so this only ever renders for preview users and admins.)
            const testingChip = entry.status === "test" ? (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-3xs font-semibold text-white/60">
                Testing
              </span>
            ) : null;
            const pipelineChip = entry.status === "review" ? (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-3xs font-semibold text-amber-200">
                In Review
              </span>
            ) : entry.status === "needs-work" ? (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-3xs font-semibold text-rose-200">
                Needs Work
              </span>
            ) : entry.status === "hidden" || entry.status === "user-hidden" ? (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-3xs font-semibold text-white/50">
                {entry.status === "user-hidden" ? "User Hidden" : "Hidden"}
              </span>
            ) : null;
            const reviewNoteBlock = entry.status === "needs-work" && entry.reviewNote ? (
              <p className="mt-1 whitespace-pre-wrap rounded border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-2xs text-rose-100">
                <span className="font-semibold">Reviewer note: </span>{entry.reviewNote}
              </p>
            ) : null;
            const modeChip = <WinConditionChip winCondition={asWinCondition(entry.winCondition)} />;
            const renderAuthor = (cls: string) => (entry.author || entry.inspiredBy) ? (
              <div className={cls}>
                {entry.author ? <span>By {entry.author}</span> : null}
                {entry.author && entry.inspiredBy ? <span className="mx-1">·</span> : null}
                {entry.inspiredBy ? <span>Inspired by {entry.inspiredBy}</span> : null}
              </div>
            ) : null;
            const mayEdit = canEdit(viewer, entry);
            const submitBtn = canMoveStatus(viewer, entry, "review") ? (
              <button
                type="button"
                onClick={() => void setPuzzleStatus(id, "review")}
                className="rounded-md border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-amber-500/25"
              >
                Submit for Review
              </button>
            ) : null;
            const withdrawBtn = !isAdmin && canMoveStatus(viewer, entry, "user-hidden") ? (
              <button
                type="button"
                onClick={() => void setPuzzleStatus(id, "user-hidden")}
                className="rounded-md border border-white/20 bg-white/10 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-white/20"
              >
                Withdraw
              </button>
            ) : null;
            const editBtn = mayEdit && onEditPuzzle ? (
              <button
                type="button"
                onClick={() => onEditPuzzle(entry)}
                className="rounded-md border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-sky-500/25"
              >
                Edit
              </button>
            ) : null;
            // Hidden puzzles are playable by clicking the tile, but that is not obvious to members
            // working in the Editor tab, so give them an explicit button.
            const playtestBtn = entry.status === "user-hidden" || entry.status === "hidden" ? (
              <button
                type="button"
                onClick={() => handleLoad(entry)}
                className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-emerald-500/25"
              >
                Playtest
              </button>
            ) : null;
            const draftingNote = noteDraft?.id === id ? noteDraft : null;
            const adminStatusSelect = isAdmin ? (
              <select
                value={entry.status}
                onChange={(e) => {
                  const next = e.target.value as PuzzleStatus;
                  // Needs Work first asks for the optional reviewer note; every other move is immediate.
                  if (next === "needs-work") setNoteDraft({ id, text: entry.reviewNote ?? "" });
                  else void setPuzzleStatus(id, next);
                }}
                onClick={(e) => e.stopPropagation()}
                aria-label="Puzzle visibility status"
                className="rounded-md border border-white/15 bg-black/40 px-2 py-1 text-xs font-semibold text-white/90 outline-none"
              >
                <option value="user-hidden">User Hidden</option>
                <option value="hidden">Hidden</option>
                <option value="review">Review</option>
                <option value="needs-work">Needs Work</option>
                <option value="test">Test</option>
                <option value="deployed">Deployed</option>
              </select>
            ) : null;
            const noteEditor = draftingNote ? (
              <div className="flex w-full flex-col gap-1">
                <textarea
                  value={draftingNote.text}
                  onChange={(e) => setNoteDraft({ id, text: e.target.value })}
                  maxLength={1000}
                  rows={3}
                  placeholder="Optional note for the puzzle's author — what needs fixing?"
                  className="w-full rounded-md border border-white/15 bg-black/40 px-2 py-1 text-xs text-white outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void setPuzzleStatus(id, "needs-work", draftingNote.text)}
                    className="rounded-md border border-rose-400/30 bg-rose-500/20 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-rose-500/35"
                  >
                    Send back
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteDraft(null)}
                    className="rounded-md border border-white/20 bg-white/10 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-white/20"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null;
            const deleteBtn = canDelete(viewer, entry) ? (
              confirmDeleteId === id ? (
                <span className="flex items-center gap-2">
                  <span className="text-2xs text-rose-200">Delete permanently?</span>
                  <button
                    type="button"
                    onClick={() => void deletePuzzle(id)}
                    className="rounded-md border border-rose-400/40 bg-rose-500/25 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-rose-500/40"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="rounded-md border border-white/20 bg-white/10 px-3 py-1 text-2xs font-semibold text-white transition hover:bg-white/20"
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(id)}
                  className="rounded-md border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-2xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
                >
                  Delete
                </button>
              )
            ) : null;
            const hasControls = isAdmin || playtestBtn || editBtn || submitBtn || withdrawBtn || deleteBtn;
            const adminControls = (
              <>
                {reviewNoteBlock}
                {hasControls ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-white/10 pt-2" onClick={(e) => e.stopPropagation()}>
                    {editBtn}
                    {playtestBtn}
                    {submitBtn}
                    {withdrawBtn}
                    {adminStatusSelect}
                    {deleteBtn}
                    {noteEditor}
                  </div>
                ) : null}
              </>
            );
            return (
              <li
                key={id}
                onClick={() => {
                  // A completed touch-hold opened the preview — swallow the trailing click so it
                  // doesn't also load the puzzle.
                  if (longPressFired.current) { longPressFired.current = false; return; }
                  handleLoad(entry);
                }}
                onTouchStart={() => startLongPress(puzzleImageSrc(entry.assetPath))}
                onTouchMove={clearLongPress}
                onTouchEnd={clearLongPress}
                onTouchCancel={clearLongPress}
                // iOS fires contextmenu on long-press; preventing it is what actually suppresses the
                // "Share / Save to Photos" image menu (-webkit-touch-callout alone does not).
                onContextMenu={(e) => e.preventDefault()}
                className={`group ${globalBackgroundStyle} border rounded cursor-pointer select-none [-webkit-touch-callout:none] p-2 sm:p-3 transition-all hover:ring-2 hover:ring-primary/60`}
              >
                {/* Mobile layout: [img title chip] / [description] / [difficulty author] / [admin] */}
                <div className="flex flex-col gap-1 sm:hidden">
                  <div className="flex items-center gap-2 min-w-0">
                    {renderImg("h-12 w-12 shrink-0 rounded border-2 border-white/80 bg-black/30 object-cover")}
                    <span className="min-w-0 flex-1 font-semibold break-words text-xs">{name}</span>
                    {modeChip}
                    {testingChip}
                    {pipelineChip}
                    {solvedChip}
                  </div>
                  {description ? <p className="text-2xs opacity-70">{description}</p> : null}
                  <div className="flex items-center gap-2 min-w-0">
                    <DifficultyDots value={difficulty} />
                    {renderAuthor("min-w-0 truncate text-3xs text-white/40")}
                  </div>
                  {adminControls}
                </div>

                {/* Desktop layout: image column + stacked content */}
                <div className="hidden gap-3 sm:flex">
                  {renderImg("h-16 w-16 shrink-0 self-center rounded border-2 border-white/80 bg-black/30 object-cover")}
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="font-semibold break-words text-base">{name}</span>
                      {modeChip}
                      {testingChip}
                    {pipelineChip}
                      {solvedChip}
                    </div>
                    <DifficultyDots value={difficulty} />
                    {description ? <p className="text-sm opacity-70 line-clamp-2">{description}</p> : null}
                    {renderAuthor("truncate text-xs text-white/40")}
                    {adminControls}
                  </div>
                </div>
              </li>
            );
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      {showTabs ? (
        <div className="flex items-center justify-between gap-2">
          <div role="tablist" className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5 text-xs">
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`flex items-center gap-1.5 rounded px-3 py-1 font-semibold capitalize transition-colors ${tab === t ? "bg-white/15 text-white" : "text-white/50 hover:text-white/80"}`}
              >
                {t}
                {(tabAttention[t] ?? 0) > 0 && t !== "puzzles" ? (
                  <span className="rounded-full bg-amber-500/80 px-1.5 text-3xs font-bold text-black">{tabAttention[t]}</span>
                ) : null}
              </button>
            ))}
          </div>
          {onEditorTab && onCreatePuzzle ? (
            <button
              type="button"
              onClick={onCreatePuzzle}
              disabled={atPuzzleCap}
              title={atPuzzleCap ? PUZZLE_CAP_MESSAGE : undefined}
              className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-emerald-500/15"
            >
              Create new puzzle
            </button>
          ) : null}
        </div>
      ) : null}
      {onEditorTab && atPuzzleCap ? (
        <p role="alert" className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          {PUZZLE_CAP_MESSAGE}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="text-sm font-semibold uppercase tracking-widest">{onReviewTab ? "Review" : onEditorTab ? "Editor" : "Puzzles"}</p>
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5 text-xs">
          {(["difficulty", "title"] as SortKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSortClick(key)}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${sortKey === key ? "bg-white/15 text-white" : "text-white/50 hover:text-white/80"}`}
            >
              {sortLabel(key)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5 text-xs">
          {(["all", "solved", "unsolved"] as SolvedFilter[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setSolvedFilter(v)}
              className={`rounded px-2 py-0.5 font-medium capitalize transition-colors ${solvedFilter === v ? "bg-white/15 text-white" : "text-white/50 hover:text-white/80"}`}
            >
              {v}
            </button>
          ))}
        </div>
        <DifficultyFilter selected={diffSelected} onToggle={toggleDifficulty} />
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value as ModeFilter)}
          aria-label="Filter by puzzle mode"
          className="rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-xs font-medium text-white/80 outline-none"
        >
          <option value="all">All Modes</option>
          {PUZZLE_WIN_CONDITIONS.map((wc) => <option key={wc} value={wc}>{WIN_CONDITION_INFO[wc].title}</option>)}
        </select>
        {statusOptions.length > 0 ? (
          <div
            className="flex items-center gap-1 rounded-lg border border-emerald-400/20 bg-emerald-500/5 p-0.5 text-xs"
            title={isAdmin ? "Admin only — filter by status" : "Filter by status"}
          >
            {statusOptions.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setStatusFilter(v)}
                className={`rounded px-2 py-0.5 font-medium capitalize transition-colors ${statusFilter === v ? "bg-emerald-600/80 text-white" : "text-white/50 hover:text-white/80"}`}
              >
                {/* Preview users see "Testing", matching the badge on the cards themselves.
                    Admins keep their existing shorter "Test" label. */}
                {v === "test" && !isAdmin ? "Testing" : STATUS_FILTER_LABEL[v]}
              </button>
            ))}
          </div>
        ) : null}
        {/* Last child of the filter row: lands after the status filter when one is shown and
            after the difficulty buttons otherwise, since that block is conditional. */}
        <span className="text-xs font-medium text-white/40">
          {sortedPuzzles.length} {sortedPuzzles.length === 1 ? "Puzzle" : "Puzzles"}
        </span>
      </div>
      {loading ? (
        <p className="text-sm opacity-60">Scanning…</p>
      ) : error ? (
        <p className="text-sm text-error">{error}</p>
      ) : onEditorTab ? (
        <EditorBody
          mine={sortedPuzzles.filter((p) => editorSection(viewer, p) === "mine")}
          inReview={sortedPuzzles.filter((p) => editorSection(viewer, p) === "in-review")}
          hasAny={puzzles.some((p) => editorSection(viewer, p) !== null)}
          renderCard={renderPuzzleCard}
        />
      ) : puzzles.length === 0 ? (
        <p className="text-sm opacity-60">No puzzles found.</p>
      ) : onReviewTab && !puzzles.some((p) => inReviewQueue(viewer, p)) ? (
        <p className="text-sm opacity-60">No member puzzles to review.</p>
      ) : sortedPuzzles.length === 0 ? (
        <p className="text-sm opacity-60">No puzzles match these filters.</p>
      ) : (
        <ul className="h-7/8 space-y-2 overflow-y-auto pr-1">
          {sortedPuzzles.map(renderPuzzleCard)}
        </ul>
      )}
      {previewSrc ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewSrc(null)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <img
            src={previewSrc}
            alt="Puzzle preview"
            draggable={false}
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.src.endsWith(DEFAULT_PUZZLE_IMAGE)) img.src = `/assets/${DEFAULT_PUZZLE_IMAGE}`;
            }}
            className="pointer-events-none max-h-[90dvh] max-w-[95vw] select-none rounded-lg border-2 border-white/80 object-contain [-webkit-touch-callout:none] [-webkit-user-select:none]"
          />
        </div>
      ) : null}
    </div>
  );
}
