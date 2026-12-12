import { z } from "zod";

import type { House } from "@/data/houses";
import { isWeekendNight } from "@/data/listing";

const DAY_MS = 24 * 60 * 60 * 1000;
const MOSCOW_OFFSET_MS = 3 * 60 * 60 * 1000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's calendar date in Moscow (UTC+3, no DST) as YYYY-MM-DD. */
export function moscowToday(now: Date = new Date()): string {
  return new Date(now.getTime() + MOSCOW_OFFSET_MS).toISOString().slice(0, 10);
}

function isoToUtc(iso: string): number {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Number of nights between two YYYY-MM-DD dates (check-out minus check-in). */
export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((isoToUtc(checkOut) - isoToUtc(checkIn)) / DAY_MS);
}

export function bookingBreakdown(
  house: Pick<House, "pricePerNight" | "weekendPricePerNight">,
  checkIn: string,
  checkOut: string,
) {
  const dates = stayNights(checkIn, checkOut);
  const weekendNights = dates.filter((date) => isWeekendNight(new Date(isoToUtc(date)).getUTCDay())).length;
  const weekdayNights = dates.length - weekendNights;
  const weekendRate = house.weekendPricePerNight ?? house.pricePerNight;
  return {
    weekdayNights,
    weekendNights,
    weekendRate,
    total: weekdayNights * house.pricePerNight + weekendNights * weekendRate,
  };
}

export function bookingTotal(
  house: Pick<House, "pricePerNight" | "weekendPricePerNight">,
  checkIn: string,
  checkOut: string,
): number {
  return bookingBreakdown(house, checkIn, checkOut).total;
}

export const bookingRequestSchema = z.object({
  houseId: z.string().trim().min(1).max(100),
  checkIn: z.string().regex(ISO_DATE, "Выберите дату заезда"),
  checkOut: z.string().regex(ISO_DATE, "Выберите дату выезда"),
  guests: z.number().int().min(1, "Укажите число гостей").max(100),
  name: z.string().trim().min(1, "Как к вам обращаться?").max(100, "Имя слишком длинное"),
  phone: z
    .string()
    .trim()
    .max(30, "Проверьте номер телефона")
    .refine((v) => {
      const digits = v.replace(/\D/g, "").length;
      return digits >= 10 && digits <= 15;
    }, "Проверьте номер телефона"),
  email: z
    .string()
    .trim()
    .max(255)
    .email("Проверьте адрес почты")
    .optional()
    .or(z.literal("")),
  comment: z.string().trim().max(1000, "Комментарий до 1000 символов").optional(),
});

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;

export type BookingCheck =
  | { ok: true; house: House; nights: number; total: number }
  | { ok: false; error: string };

/** Every night of a stay as YYYY-MM-DD: check-in day up to the day before check-out. */
export function stayNights(checkIn: string, checkOut: string): string[] {
  const n = nightsBetween(checkIn, checkOut);
  const start = isoToUtc(checkIn);
  return Array.from({ length: Math.max(0, n) }, (_, i) =>
    new Date(start + i * DAY_MS).toISOString().slice(0, 10),
  );
}

/** Business rules for a booking request, shared by the form and the server. */
export function checkBooking(
  input: Pick<BookingRequestInput, "houseId" | "checkIn" | "checkOut" | "guests">,
  today: string,
  house: House | undefined,
): BookingCheck {
  if (!house || house.id !== input.houseId) return { ok: false, error: "Дом не найден" };
  if (input.checkIn < today) return { ok: false, error: "Дата заезда уже прошла" };
  const nights = nightsBetween(input.checkIn, input.checkOut);
  if (nights < 1) return { ok: false, error: "Дата выезда должна быть позже даты заезда" };
  if (nights > 60) return { ok: false, error: "Можно забронировать не больше 60 суток" };
  if (nights < house.minNights) {
    return {
      ok: false,
      error: `В этом доме минимум ${house.minNights} ${house.minNights === 1 ? "сутки" : "суток"}`,
    };
  }
  if (input.guests < 1 || input.guests > house.guests) {
    return { ok: false, error: `Дом вмещает до ${house.guests} гостей` };
  }
  if (house.availableDates) {
    const free = new Set(house.availableDates);
    if (!stayNights(input.checkIn, input.checkOut).every((d) => free.has(d))) {
      return { ok: false, error: "Часть выбранных дат недоступна — выберите свободные дни" };
    }
  }
  return { ok: true, house, nights, total: bookingTotal(house, input.checkIn, input.checkOut) };
}
