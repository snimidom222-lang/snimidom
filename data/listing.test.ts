import { describe, expect, it } from "vitest";

import {
  datesFrom,
  formToRow,
  isWeekendNight,
  listingFormSchema,
  listingToHouse,
  mergeDates,
  type ListingForm,
} from "@/data/listing";

const valid: ListingForm = {
  title: "Дом у пруда",
  town: "Истра",
  direction: "Новорижское шоссе",
  distanceKm: 40,
  pricePerNight: 15000,
  guests: 6,
  bedrooms: 2,
  areaM2: 120,
  minNights: 1,
  amenities: ["banya"],
  description: "Уютный дом у пруда с баней на дровах и большой террасой.",
  lat: 55.91,
  lng: 36.86,
  photos: ["owner/1.jpg"],
  availableDates: ["2026-12-01"],
};

describe("owner house form", () => {
  it("preserves the optional weekend price when saving and reading a house", () => {
    const row = formToRow({ ...valid, weekendPricePerNight: 25000 });
    expect(row.weekend_price_per_night).toBe(25000);
    expect(listingToHouse({ id: "weekend", ...row }, []).weekendPricePerNight).toBe(25000);
    expect(formToRow(valid).weekend_price_per_night).toBeNull();
  });

  it("requires a price, guest count, at least one photo and one free day", () => {
    expect(listingFormSchema.safeParse(valid).success).toBe(true);
    expect(listingFormSchema.safeParse({ ...valid, pricePerNight: Number.NaN }).success).toBe(false);
    expect(listingFormSchema.safeParse({ ...valid, guests: 0 }).success).toBe(false);
    expect(listingFormSchema.safeParse({ ...valid, photos: [] }).success).toBe(false);
    expect(listingFormSchema.safeParse({ ...valid, availableDates: [] }).success).toBe(false);
  });

  it("stores free days once each, in date order", () => {
    const row = formToRow({ ...valid, availableDates: ["2026-12-03", "2026-12-01", "2026-12-03"] });
    expect(row.available_dates).toEqual(["2026-12-01", "2026-12-03"]);
  });

  it("shows an owner house in the catalog with its free days and no rating yet", () => {
    const house = listingToHouse(
      { id: "x", ...formToRow(valid) },
      ["https://example.test/1.jpg"],
    );
    expect(house).toMatchObject({ rating: null, availableDates: ["2026-12-01"], pricePerNight: 15000 });
  });
});

describe("owner house location and free days", () => {
  it("requires a point on the map inside Moscow or the Moscow region", () => {
    expect(listingFormSchema.safeParse({ ...valid, lat: null }).success).toBe(false);
    expect(listingFormSchema.safeParse({ ...valid, lng: Number.NaN }).success).toBe(false);
    // Saint Petersburg is outside the region
    expect(listingFormSchema.safeParse({ ...valid, lat: 59.94, lng: 30.31 }).success).toBe(false);
    // Kremlin
    expect(listingFormSchema.safeParse({ ...valid, lat: 55.752, lng: 37.617 }).success).toBe(true);
  });

  it("allows at most 800 free days", () => {
    const many = datesFrom("2026-12-01", 801);
    expect(listingFormSchema.safeParse({ ...valid, availableDates: many }).success).toBe(false);
    expect(listingFormSchema.safeParse({ ...valid, availableDates: many.slice(0, 800) }).success).toBe(true);
  });

  it("weekend shortcut marks only Friday and Saturday nights", () => {
    // 2026-12-04 is a Friday
    expect(datesFrom("2026-11-30", 14, isWeekendNight)).toEqual([
      "2026-12-04",
      "2026-12-05",
      "2026-12-11",
      "2026-12-12",
    ]);
  });

  it("adding days keeps them sorted without duplicates", () => {
    expect(mergeDates(["2026-12-03", "2026-12-01"], ["2026-12-01", "2026-12-02"])).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
  });
});
