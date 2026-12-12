import { useServerFn } from "@tanstack/react-start";
import { format, subDays } from "date-fns";
import { ru as ruDateFns } from "date-fns/locale";
import { CalendarDays, CheckCircle2, Loader2, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { DateRange } from "react-day-picker";
import { ru } from "react-day-picker/locale";

import { PHONE_DISPLAY, PHONE_HREF } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { bookingBreakdown, bookingRequestSchema, checkBooking, moscowToday, nightsBetween } from "@/data/booking";
import { formatPrice, guestsWord, type House } from "@/data/houses";
import { submitBookingRequest } from "@/lib/booking.functions";
import { cn } from "@/lib/utils";

const toIso = (d: Date) => format(d, "yyyy-MM-dd");
const nightsWord = (n: number) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "сутки";
  return "суток";
};

export function BookingForm({ house }: { house: House }) {
  const submit = useServerFn(submitBookingRequest);
  const [range, setRange] = useState<DateRange | undefined>();
  const [guests, setGuests] = useState<number>(Math.min(2, house.guests));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<{ checkIn: string; checkOut: string } | null>(null);

  const checkIn = range?.from ? toIso(range.from) : "";
  const checkOut = range?.to ? toIso(range.to) : "";
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const pricing = nights > 0 ? bookingBreakdown(house, checkIn, checkOut) : null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!checkIn || !checkOut) return setError("Выберите даты заезда и выезда");
    const parsed = bookingRequestSchema.safeParse({
      houseId: house.id,
      checkIn,
      checkOut,
      guests,
      name,
      phone,
      email,
      comment,
    });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Проверьте форму");
    const rules = checkBooking(parsed.data, moscowToday(), house);
    if (!rules.ok) return setError(rules.error);

    setPending(true);
    try {
      const res = await submit({ data: parsed.data });
      if (res.ok) setSent({ checkIn, checkOut });
      else setError(res.error);
    } catch {
      setError("Не удалось отправить заявку. Попробуйте ещё раз или позвоните нам.");
    } finally {
      setPending(false);
    }
  };

  const freeDays = house.availableDates ? new Set(house.availableDates) : null;
  const fmt = (iso: string) => format(new Date(iso + "T00:00:00"), "d MMMM", { locale: ruDateFns });

  if (sent) {
    return (
      <div className="rounded-2xl bg-secondary p-5 text-secondary-foreground" role="status">
        <CheckCircle2 className="size-8 text-forest" aria-hidden />
        <h3 className="mt-3 text-2xl">Заявка отправлена</h3>
        <p className="mt-2 text-sm leading-relaxed">
          {house.title}, {fmt(sent.checkIn)} — {fmt(sent.checkOut)}. Менеджер свяжется с вами по
          телефону {phone}, чтобы подтвердить бронь.
        </p>
        <Button
          variant="outline"
          className="mt-4 w-full"
          onClick={() => {
            setSent(null);
            setRange(undefined);
          }}
        >
          Отправить ещё одну заявку
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate aria-label="Заявка на бронирование">
      <div className="space-y-1.5">
        <Label>Даты</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className={cn(
                "h-11 w-full justify-start rounded-xl text-left font-normal",
                !range?.from && "text-muted-foreground",
              )}
            >
              <CalendarDays className="text-primary" />
              {range?.from
                ? range.to
                  ? `${fmt(checkIn)} — ${fmt(checkOut)}`
                  : `${fmt(checkIn)} — выезд?`
                : "Заезд — выезд"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="range"
              locale={ru}
              selected={range}
              onSelect={setRange}
              numberOfMonths={1}
              disabled={[
                { before: new Date(moscowToday() + "T00:00:00") },
                // A free night d also makes d+1 clickable as the check-out day.
                ...(freeDays
                  ? [(d: Date) => !freeDays.has(toIso(d)) && !freeDays.has(toIso(subDays(d, 1)))]
                  : []),
              ]}
              excludeDisabled
              {...(freeDays && house.availableDates?.[0]
                ? {
                    defaultMonth: new Date(
                      (house.availableDates.find((d) => d >= moscowToday()) ?? house.availableDates[0]) +
                        "T00:00:00",
                    ),
                  }
                : {})}
              initialFocus
              className="pointer-events-auto p-3"
            />
            {freeDays && (
              <p className="border-t px-4 py-2 text-xs text-muted-foreground">
                Доступны только свободные даты
              </p>
            )}
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-guests">Гости</Label>
        <Select value={String(guests)} onValueChange={(v) => setGuests(Number(v))}>
          <SelectTrigger id="booking-guests" className="h-11 w-full rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {Array.from({ length: house.guests }, (_, i) => i + 1).map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n} {guestsWord(n)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-name">Имя</Label>
        <Input
          id="booking-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          autoComplete="name"
          className="h-11 rounded-xl"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-phone">Телефон</Label>
        <Input
          id="booking-phone"
          type="tel"
          inputMode="tel"
          placeholder="+7 900 000-00-00"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={30}
          autoComplete="tel"
          className="h-11 rounded-xl"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-email">
          Почта <span className="font-normal text-muted-foreground">— необязательно</span>
        </Label>
        <Input
          id="booking-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={255}
          autoComplete="email"
          className="h-11 rounded-xl"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="booking-comment">
          Пожелания <span className="font-normal text-muted-foreground">— необязательно</span>
        </Label>
        <Textarea
          id="booking-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Например: нужна баня в субботу вечером"
          className="rounded-xl"
        />
      </div>

      {pricing && (
        <div className="space-y-2 border-t pt-3 text-sm">
          {pricing.weekdayNights > 0 && (
            <div className="flex flex-wrap justify-between gap-2 text-muted-foreground">
              <span>Обычная цена · {pricing.weekdayNights} {nightsWord(pricing.weekdayNights)}</span>
              <span>{formatPrice(house.pricePerNight)} / сутки</span>
            </div>
          )}
          {pricing.weekendNights > 0 && (
            <div className="flex flex-wrap justify-between gap-2 text-muted-foreground">
              <span>Выходные · {pricing.weekendNights} {nightsWord(pricing.weekendNights)}</span>
              <span>{formatPrice(pricing.weekendRate)}</span>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-2">
            <span>Итого за {nights} {nightsWord(nights)}</span>
            <span className="text-base font-semibold">{formatPrice(pricing.total)}</span>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        Отправить заявку
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Это ещё не оплата — менеджер перезвонит и подтвердит даты.
      </p>
      <a
        href={PHONE_HREF}
        className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <Phone className="size-4" aria-hidden /> Или позвоните: {PHONE_DISPLAY}
      </a>
    </form>
  );
}
