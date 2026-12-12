import { describe, expect, it } from "vitest";

import { parseCatalogSearch } from "@/data/catalog-search";
import { HOUSES, filterHouses, type House } from "@/data/houses";

/** A catalog house with its weekend rate forced, for filter tests. */
function withWeekendRate(id: string, rate: number | null): House {
  const house = HOUSES.find((h) => h.id === id);
  if (!house) throw new Error(`no such house in the catalog: ${id}`);
  return { ...house, weekendPricePerNight: rate };
}

describe("filterHouses", () => {
  it("keeps only houses that fit at least the requested number of guests", () => {
    const result = filterHouses(HOUSES, { guests: 20 });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((h) => h.guests >= 20)).toBe(true);
  });

  it("requires every selected amenity (bath house AND pool)", () => {
    const result = filterHouses(HOUSES, { amenities: ["banya", "pool"] });
    expect(result.map((h) => h.id)).toEqual(["kottedzh-pushkino"]);
  });

  it("treats the price as an inclusive per-night maximum", () => {
    const result = filterHouses(HOUSES, { price: 14000 });
    expect(result.map((h) => h.id).sort()).toEqual(["a-frame-na-ruze", "lesnoi-dom-chekhov"]);
  });

  it("drops houses whose weekend night costs more than the limit", () => {
    const houses = [
      withWeekendRate("sosnovyi-dom-istra", 30000),
      withWeekendRate("usadba-s-basseinom-zvenigorod", 60000),
    ];
    expect(filterHouses(houses, { weekendPrice: 40000 }).map((h) => h.id)).toEqual([
      "sosnovyi-dom-istra",
    ]);
  });

  it("judges a house without a weekend rate by its usual price", () => {
    // brevenchatyi-dom-na-ozere costs 21 000 a night and sets no weekend rate
    const houses = [withWeekendRate("brevenchatyi-dom-na-ozere", null)];
    expect(filterHouses(houses, { weekendPrice: 20000 })).toEqual([]);
    expect(filterHouses(houses, { weekendPrice: 25000 }).map((h) => h.id)).toEqual([
      "brevenchatyi-dom-na-ozere",
    ]);
  });

  it("keeps the weekday and weekend limits independent", () => {
    const houses = [
      withWeekendRate("sosnovyi-dom-istra", 30000), // 24 000 usual
      withWeekendRate("barnhouse-yakhroma", null), // 16 000 usual
    ];
    expect(
      filterHouses(houses, { price: 25000, weekendPrice: 40000 }).map((h) => h.id).sort(),
    ).toEqual(["barnhouse-yakhroma", "sosnovyi-dom-istra"]);
    expect(
      filterHouses(houses, { price: 25000, weekendPrice: 20000 }).map((h) => h.id),
    ).toEqual(["barnhouse-yakhroma"]);
  });

  it("filters by side of the world, including all its highways", () => {
    const result = filterHouses(HOUSES, { side: "Запад" });
    expect(result.length).toBeGreaterThan(0);
    expect(
      result.every((h) =>
        ["Новорижское шоссе", "Рублёво-Успенское шоссе", "Минское шоссе"].includes(h.direction),
      ),
    ).toBe(true);
  });

  it("sorts by price ascending", () => {
    const prices = filterHouses(HOUSES, { sort: "price-asc" }).map((h) => h.pricePerNight);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("narrows a side to its selected highway", () => {
    const search = parseCatalogSearch({ side: "Запад", direction: "Минское шоссе" });
    expect(filterHouses(HOUSES, search).map((h) => h.id)).toEqual(["a-frame-na-ruze"]);
  });
});

describe("parseCatalogSearch", () => {
  it("drops unknown amenities and invalid guest counts", () => {
    expect(parseCatalogSearch({ guests: "abc", amenities: ["pool", "spaceship"] })).toMatchObject({
      guests: undefined,
      amenities: ["pool"],
    });
  });

  it("reads the weekend price limit and ignores a broken one", () => {
    expect(parseCatalogSearch({ weekendPrice: "25000" }).weekendPrice).toBe(25000);
    expect(parseCatalogSearch({ weekendPrice: "-5" }).weekendPrice).toBeUndefined();
  });
});
