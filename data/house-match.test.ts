import { describe, expect, it } from "vitest";

import { matchQuerySchema, normalizeMatches } from "@/data/house-match";
import { HOUSES } from "@/data/houses";

const m = (houseId: string, fit: string) => ({ houseId, fit, reasons: ["r"], caveats: [] });

describe("normalizeMatches", () => {
  it("shows only houses that exist in the catalog, each once", () => {
    const result = normalizeMatches(
      { summary: "s", matches: [m("osobnyak-zhukovka", "good"), m("made-up-house", "excellent"), m("osobnyak-zhukovka", "excellent")] },
      HOUSES,
    );
    expect(result.matches.map((x) => x.houseId)).toEqual(["osobnyak-zhukovka"]);
  });

  it("puts the best fits first and shows at most 4 houses", () => {
    const result = normalizeMatches(
      {
        summary: "s",
        matches: [
          m("a-frame-na-ruze", "partial"),
          m("barnhouse-yakhroma", "good"),
          m("villa-nakhabino", "excellent"),
          m("kottedzh-pushkino", "good"),
          m("lesnoi-dom-chekhov", "good"),
        ],
      },
      HOUSES,
    );
    expect(result.matches.map((x) => x.houseId)).toEqual([
      "villa-nakhabino",
      "barnhouse-yakhroma",
      "kottedzh-pushkino",
      "lesnoi-dom-chekhov",
    ]);
  });
});

describe("matchQuerySchema", () => {
  it("rejects descriptions shorter than 10 characters", () => {
    expect(matchQuerySchema.safeParse({ query: "  баня  " }).success).toBe(false);
    expect(matchQuerySchema.safeParse({ query: "баня на 10 человек" }).success).toBe(true);
  });
});
