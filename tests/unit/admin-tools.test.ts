import { describe, it, expect } from "vitest";
import { ADMIN_TOOLS, adminToolsFor, adminToolsPageLinks } from "@/util/admin-tools";

describe("admin menu tools", () => {
  it("offers the production admin pages", () => {
    const hrefs = adminToolsFor("production").map((t) => t.href);
    expect(hrefs).toEqual(["/admin/tools", "/admin/cards-impl", "/internal/quiz-stats"]);
  });

  it("adds dev-only tools in development only", () => {
    expect(adminToolsFor("development").map((t) => t.href)).toContain("/internal/zzCardCodeGenerator");
    expect(adminToolsFor("production").map((t) => t.href)).not.toContain("/internal/zzCardCodeGenerator");
    expect(adminToolsFor(undefined).map((t) => t.href)).not.toContain("/internal/zzCardCodeGenerator");
  });

  it("only lists real pages", async () => {
    const { existsSync } = await import("node:fs");
    for (const t of ADMIN_TOOLS) {
      // The cards-impl page and friends live under pages/<href>.tsx.
      expect(existsSync(`pages${t.href}.tsx`), t.href).toBe(true);
    }
  });

  it("the Admin Tools page links every menu tool except itself", () => {
    expect(adminToolsPageLinks("production").map((t) => t.href)).toEqual([
      "/admin/cards-impl", "/internal/quiz-stats",
    ]);
  });

  it("the page lists the dev-only generator last, in development", () => {
    const hrefs = adminToolsPageLinks("development").map((t) => t.href);
    expect(hrefs[hrefs.length - 1]).toBe("/internal/zzCardCodeGenerator");
  });

  it("Security is linked from neither the menu nor the page", () => {
    expect(adminToolsFor("development").map((t) => t.href)).not.toContain("/internal/security");
    expect(adminToolsPageLinks("development").map((t) => t.href)).not.toContain("/internal/security");
  });
});
