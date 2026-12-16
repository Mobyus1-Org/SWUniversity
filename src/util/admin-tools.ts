/**
 * The Admin menu's tool list. Every entry is an admin-gated page; the server guards
 * (`requireAdminPage`) are the real protection, this only decides what the menu offers.
 */
export type AdminTool = {
  label: string;
  href: string;
  /** Dev-only pages redirect home outside `NODE_ENV=development`, so the menu hides them too. */
  devOnly?: boolean;
};

export const ADMIN_TOOLS: AdminTool[] = [
  { label: "Admin Tools", href: "/admin/tools" },
  { label: "Card Implementation", href: "/admin/cards-impl" },
  { label: "Quiz Stats", href: "/internal/quiz-stats" },
  { label: "Card Code Generator", href: "/internal/zzCardCodeGenerator", devOnly: true },
];

export function adminToolsFor(nodeEnv: string | undefined = process.env.NODE_ENV): AdminTool[] {
  return ADMIN_TOOLS.filter((t) => !t.devOnly || nodeEnv === "development");
}

/** The "Tools" list on /admin/tools: everything in the menu except the page itself. */
export function adminToolsPageLinks(nodeEnv: string | undefined = process.env.NODE_ENV): AdminTool[] {
  return adminToolsFor(nodeEnv).filter((t) => t.href !== "/admin/tools");
}

/** Seafoam green, so the Admin menu reads as distinct from the blue player-facing nav. */
export const ADMIN_SEAFOAM = "#71eeb8";
