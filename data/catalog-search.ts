import { AMENITY_KEYS, DIRECTIONS, SIDES, type AmenityKey, type Direction, type Side, type SortKey } from "@/data/houses";

export interface CatalogSearch {
  guests?: number | undefined;
  price?: number | undefined;
  weekendPrice?: number | undefined;
  amenities?: AmenityKey[] | undefined;
  direction?: Direction | undefined;
  side?: Side | undefined;
  sort?: SortKey | undefined;
  view?: "list" | "map" | undefined;
}

function toPositiveInt(v: unknown): number | undefined {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
}

export function parseCatalogSearch(raw: Record<string, unknown>): CatalogSearch {
  const amenitiesRaw = raw["amenities"];
  const list = Array.isArray(amenitiesRaw)
    ? amenitiesRaw
    : typeof amenitiesRaw === "string"
      ? amenitiesRaw.split(",")
      : [];
  const amenities = list.filter((a): a is AmenityKey => AMENITY_KEYS.includes(a as AmenityKey));
  const direction = DIRECTIONS.find((d) => d === raw["direction"]);
  const sortRaw = raw["sort"];
  const sort: SortKey | undefined =
    sortRaw === "price-asc" || sortRaw === "price-desc" || sortRaw === "popular" ? sortRaw : undefined;
  const view = raw["view"] === "map" ? "map" : raw["view"] === "list" ? "list" : undefined;

  return {
    guests: toPositiveInt(raw["guests"]),
    price: toPositiveInt(raw["price"]),
    weekendPrice: toPositiveInt(raw["weekendPrice"]),
    amenities: amenities.length ? amenities : undefined,
    direction,
    side: SIDES.find((x) => x === raw["side"]),
    sort,
    view,
  };
}
