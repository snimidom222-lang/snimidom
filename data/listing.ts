import { z } from "zod";

import { AMENITY_KEYS, DIRECTIONS, type AmenityKey, type Direction, type House } from "@/data/houses";

export const LISTING_STATUSES = ["pending", "approved", "rejected"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const STATUS_LABELS: Record<ListingStatus, string> = {
  pending: "На проверке",
  approved: "Опубликован",
  rejected: "Отклонён",
};

export const MAX_PHOTOS = 10;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_FREE_DAYS = 800;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A generous box around Moscow and the Moscow region (up to ~300 km from MKAD). */
export const REGION_BOUNDS = { latMin: 53, latMax: 58.5, lngMin: 33, lngMax: 42.5 } as const;
const REGION_MESSAGE = "Точка должна быть в Москве или Подмосковье";

const dayMs = 24 * 60 * 60 * 1000;
const isoToUtc = (iso: string) => Date.parse(iso + "T00:00:00Z");
const utcToIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** `days` consecutive dates starting at `fromIso`; `keep` filters by weekday (0 = Sunday). */
export function datesFrom(fromIso: string, days: number, keep?: (weekday: number) => boolean): string[] {
  const start = isoToUtc(fromIso);
  const out: string[] = [];
  for (let i = 0; i < days; i++) {
    const ms = start + i * dayMs;
    if (!keep || keep(new Date(ms).getUTCDay())) out.push(utcToIso(ms));
  }
  return out;
}

/** Friday and Saturday nights — the usual weekend stay. */
export const isWeekendNight = (weekday: number) => weekday === 5 || weekday === 6;

/** Sorted, de-duplicated union of free days. */
export function mergeDates(a: readonly string[], b: readonly string[]): string[] {
  return [...new Set([...a, ...b])].sort();
}

const int = (min: number, max: number, label: string) =>
  z
    .number({ invalid_type_error: `Укажите ${label}` })
    .int(`Укажите ${label} целым числом`)
    .min(min, `${label[0]?.toUpperCase()}${label.slice(1)}: от ${min}`)
    .max(max, `${label[0]?.toUpperCase()}${label.slice(1)}: до ${max}`);

/** What an owner fills in for a house; mirrors the database checks. */
export const listingFormSchema = z.object({
  title: z.string().trim().min(3, "Название — от 3 символов").max(100, "Название — до 100 символов"),
  town: z.string().trim().min(2, "Укажите населённый пункт").max(80),
  direction: z.enum(DIRECTIONS, { errorMap: () => ({ message: "Выберите направление" }) }),
  distanceKm: int(0, 300, "расстояние от МКАД"),
  pricePerNight: int(1000, 1_000_000, "цену за сутки"),
  weekendPricePerNight: int(1000, 1_000_000, "цену выходных").nullable().optional(),
  guests: int(1, 100, "число гостей"),
  bedrooms: int(0, 50, "число спален"),
  areaM2: int(10, 5000, "площадь"),
  minNights: int(1, 30, "минимум суток"),
  amenities: z.array(z.enum(AMENITY_KEYS as [AmenityKey, ...AmenityKey[]])),
  description: z
    .string()
    .trim()
    .min(30, "Опишите дом подробнее — от 30 символов")
    .max(3000, "Описание — до 3000 символов"),
  lat: z
    .number({ invalid_type_error: "Отметьте дом на карте или укажите широту" })
    .min(REGION_BOUNDS.latMin, REGION_MESSAGE)
    .max(REGION_BOUNDS.latMax, REGION_MESSAGE),
  lng: z
    .number({ invalid_type_error: "Отметьте дом на карте или укажите долготу" })
    .min(REGION_BOUNDS.lngMin, REGION_MESSAGE)
    .max(REGION_BOUNDS.lngMax, REGION_MESSAGE),
  photos: z
    .array(z.string().min(1))
    .min(1, "Добавьте хотя бы одно фото")
    .max(MAX_PHOTOS, `Не больше ${MAX_PHOTOS} фото`),
  availableDates: z
    .array(z.string().regex(ISO_DATE))
    .min(1, "Отметьте в календаре хотя бы один свободный день")
    .max(MAX_FREE_DAYS, `Не больше ${MAX_FREE_DAYS} свободных дней`),
});

export type ListingForm = z.infer<typeof listingFormSchema>;

export interface ListingRow {
  id: string;
  title: string;
  town: string;
  direction: string;
  distance_km: number;
  price_per_night: number;
  weekend_price_per_night?: number | null;
  guests: number;
  bedrooms: number;
  area_m2: number;
  min_nights: number;
  amenities: string[];
  description: string;
  lat: number | null;
  lng: number | null;
  photos: string[];
  available_dates: string[];
}

export function formToRow(f: ListingForm) {
  return {
    title: f.title,
    town: f.town,
    direction: f.direction,
    distance_km: f.distanceKm,
    price_per_night: f.pricePerNight,
    weekend_price_per_night: f.weekendPricePerNight ?? null,
    guests: f.guests,
    bedrooms: f.bedrooms,
    area_m2: f.areaM2,
    min_nights: f.minNights,
    amenities: f.amenities,
    description: f.description,
    lat: f.lat,
    lng: f.lng,
    photos: f.photos,
    available_dates: [...new Set(f.availableDates)].sort(),
  };
}

/** Owner house → catalog house. `photoUrls` are display URLs in the same order as `row.photos`. */
export function listingToHouse(row: ListingRow, photoUrls: string[]): House {
  const direction = (DIRECTIONS as readonly string[]).includes(row.direction)
    ? (row.direction as Direction)
    : "Москва";
  return {
    id: row.id,
    title: row.title,
    town: row.town,
    direction,
    distanceKm: row.distance_km,
    pricePerNight: row.price_per_night,
    weekendPricePerNight: row.weekend_price_per_night ?? null,
    guests: row.guests,
    bedrooms: row.bedrooms,
    areaM2: row.area_m2,
    minNights: row.min_nights,
    rating: null,
    reviews: 0,
    amenities: row.amenities.filter((a): a is AmenityKey => AMENITY_KEYS.includes(a as AmenityKey)),
    images: photoUrls.filter(Boolean),
    description: row.description,
    lat: row.lat,
    lng: row.lng,
    availableDates: [...row.available_dates].sort(),
  };
}
