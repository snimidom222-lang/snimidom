import { z } from "zod";

import { amenityLabel, type House } from "@/data/houses";

export const MATCH_QUERY_MIN = 10;
export const MATCH_QUERY_MAX = 1000;
/** At most this many houses are shown for one request. */
export const MAX_MATCHES = 4;
const MAX_POINTS = 4;

export const matchQuerySchema = z.object({
  query: z
    .string()
    .trim()
    .min(MATCH_QUERY_MIN, `Опишите отдых подробнее — хотя бы ${MATCH_QUERY_MIN} символов`)
    .max(MATCH_QUERY_MAX, `Слишком длинное описание — до ${MATCH_QUERY_MAX} символов`),
});

export const MATCH_FITS = ["excellent", "good", "partial"] as const;
export type MatchFit = (typeof MATCH_FITS)[number];

export const FIT_LABELS: Record<MatchFit, string> = {
  excellent: "Отлично подходит",
  good: "Хорошо подходит",
  partial: "Подходит частично",
};

export interface HouseMatch {
  houseId: string;
  fit: MatchFit;
  reasons: string[];
  caveats: string[];
}

export interface MatchResult {
  summary: string;
  matches: HouseMatch[];
}

/** Compact, factual description of every house the model is allowed to pick from. */
export function catalogForPrompt(houses: House[]): string {
  return houses
    .map((h) =>
      [
        `id: ${h.id}`,
        `название: ${h.title}`,
        `место: ${h.town}, ${h.direction}, ${h.distanceKm === 0 ? "в Москве" : `${h.distanceKm} км от МКАД`}`,
        `цена: ${h.pricePerNight} ₽ за сутки, минимум ${h.minNights} сут.`,
        `цена выходных (ночи пятницы и субботы, выезд в воскресенье): ${h.weekendPricePerNight ?? h.pricePerNight} ₽ за сутки`,
        `вместимость: до ${h.guests} гостей, спален ${h.bedrooms}, ${h.areaM2} м²`,
        h.rating === null ? "рейтинг: новый дом, отзывов пока нет" : `рейтинг: ${h.rating} (${h.reviews} отзывов)`,
        ...(h.availableDates
          ? [`свободные даты (сдаётся только в эти дни): ${h.availableDates.slice(0, 120).join(", ")}`]
          : []),
        `развлечения: ${h.amenities.map(amenityLabel).join(", ") || "нет"}`,
        `описание: ${h.description}`,
      ].join("\n"),
    )
    .join("\n\n");
}

function cleanList(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((s): s is string => typeof s === "string")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_POINTS);
}

/** Keeps only houses that exist in the catalog (once each), best fit first, capped at MAX_MATCHES. */
export function normalizeMatches(
  raw: { summary?: unknown; matches?: unknown },
  houses: House[],
): MatchResult {
  const known = new Set(houses.map((h) => h.id));
  const seen = new Set<string>();
  const matches: HouseMatch[] = [];
  for (const m of Array.isArray(raw.matches) ? raw.matches : []) {
    if (!m || typeof m !== "object") continue;
    const { houseId, fit, reasons, caveats } = m as Record<string, unknown>;
    if (typeof houseId !== "string" || !known.has(houseId) || seen.has(houseId)) continue;
    seen.add(houseId);
    matches.push({
      houseId,
      fit: MATCH_FITS.includes(fit as MatchFit) ? (fit as MatchFit) : "partial",
      reasons: cleanList(reasons),
      caveats: cleanList(caveats),
    });
  }
  const rank = (f: MatchFit) => MATCH_FITS.indexOf(f);
  matches.sort((a, b) => rank(a.fit) - rank(b.fit));
  return {
    summary: typeof raw.summary === "string" ? raw.summary.trim() : "",
    matches: matches.slice(0, MAX_MATCHES),
  };
}
