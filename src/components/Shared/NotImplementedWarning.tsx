import React from "react";
import { createPortal } from "react-dom";

import { DiscordLink } from "@/util/const";

/**
 * Yellow hazard triangle shown next to a card the engine doesn't implement yet. Clicking it opens
 * a popup explaining that and pointing at the Discord.
 *
 * Deliberately a `span role="button"`, not a `<button>`: it sits inside card-picker rows that are
 * themselves buttons, and it must swallow the click so it doesn't also select the card or toggle
 * the picker.
 */
export function NotImplementedWarning({ cardLabel }: { cardLabel?: string }) {
  const [open, setOpen] = React.useState(false);

  const openPopup = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
  };

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        aria-label={cardLabel ? `${cardLabel} is not implemented yet` : "This card is not implemented yet"}
        title="Not implemented yet — click for details"
        onClick={openPopup}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openPopup(e); }}
        className="ml-1 inline-flex shrink-0 cursor-pointer items-center align-middle text-amber-400 transition hover:text-amber-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 rounded-sm"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M12 2.5 22.5 20.5H1.5L12 2.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="11" y="9" width="2" height="6" rx="1" fill="#1f1300" />
          <circle cx="12" cy="17.5" r="1.1" fill="#1f1300" />
        </svg>
      </span>
      {open && typeof document !== "undefined"
        ? createPortal(<NotImplementedPopup cardLabel={cardLabel} onClose={() => setOpen(false)} />, document.body)
        : null}
    </>
  );
}

function NotImplementedPopup({ cardLabel, onClose }: { cardLabel?: string; onClose: () => void }) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4"
      onClick={(e) => { e.stopPropagation(); onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Card not implemented"
        className="w-full max-w-sm space-y-3 rounded-xl border border-amber-400/40 bg-[rgba(10,15,35,0.98)] p-5 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 text-amber-300">
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
            <path d="M12 2.5 22.5 20.5H1.5L12 2.5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="11" y="9" width="2" height="6" rx="1" fill="#1f1300" />
            <circle cx="12" cy="17.5" r="1.1" fill="#1f1300" />
          </svg>
          <h2 className="text-sm font-semibold">Card not implemented</h2>
        </div>
        <p className="text-sm text-white/80">
          {cardLabel ? <span className="font-semibold text-white">{cardLabel}</span> : "This card"} hasn&apos;t been implemented
          yet. Any puzzles using it may not perform correctly.
        </p>
        <p className="text-sm text-white/80">
          If you&apos;d like to add it to our implementation priority list, feel free to let us know on our{" "}
          <a href={DiscordLink} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-300 underline underline-offset-2 hover:text-sky-200">
            Discord
          </a>
          !
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
