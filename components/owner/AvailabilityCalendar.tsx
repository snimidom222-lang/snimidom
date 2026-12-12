import { format } from "date-fns";
import { ru } from "react-day-picker/locale";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { moscowToday } from "@/data/booking";
import { datesFrom, isWeekendNight, MAX_FREE_DAYS, mergeDates } from "@/data/listing";

const toIso = (d: Date) => format(d, "yyyy-MM-dd");
const SPAN_DAYS = 92;

function daysWord(n: number) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "день";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "дня";
  return "дней";
}

/** Owner marks the nights the house can be rented; each marked day is a free night. */
export function AvailabilityCalendar({
  value,
  onChange,
}: {
  value: string[];
  onChange: (dates: string[]) => void;
}) {
  const today = moscowToday();
  const selected = useMemo(() => value.map((d) => new Date(d + "T00:00:00")), [value]);
  const upcoming = value.filter((d) => d >= today).length;

  return (
    <div className="rounded-2xl border bg-card">
      <div className="flex flex-wrap gap-2 border-b p-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onChange(mergeDates(value, datesFrom(today, SPAN_DAYS)).slice(0, MAX_FREE_DAYS))}
        >
          Все дни на 3 месяца
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            onChange(mergeDates(value, datesFrom(today, SPAN_DAYS, isWeekendNight)).slice(0, MAX_FREE_DAYS))
          }
        >
          Выходные (пт и сб) на 3 месяца
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange([])} disabled={!value.length}>
          Очистить
        </Button>
      </div>
      <div className="flex justify-center overflow-x-auto">
        <Calendar
          mode="multiple"
          locale={ru}
          numberOfMonths={2}
          selected={selected}
          onSelect={(days) => onChange(mergeDates([], (days ?? []).map(toIso)).slice(0, MAX_FREE_DAYS))}
          disabled={{ before: new Date(today + "T00:00:00") }}
          className="p-3 [--cell-size:2.4rem]"
        />
      </div>
      <p className="border-t px-4 py-2.5 text-sm text-muted-foreground">
        Нажмите на день, чтобы отметить или снять его. Отмечено:{" "}
        <span className="font-medium text-foreground">
          {upcoming} {daysWord(upcoming)}
        </span>{" "}
        — гости смогут забронировать только эти ночи.
      </p>
    </div>
  );
}
