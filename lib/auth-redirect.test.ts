import { describe, expect, it } from "vitest";

import { safeRedirect } from "@/lib/auth-redirect";

describe("after sign-in destination", () => {
  it("returns to the page the owner came from", () => {
    expect(safeRedirect("/owner/new")).toBe("/owner/new");
  });

  it("never sends people to another site", () => {
    expect(safeRedirect("//evil.example/x")).toBe("/owner");
    expect(safeRedirect("https://evil.example/owner")).toBe("/owner");
    expect(safeRedirect(undefined)).toBe("/owner");
  });
});
