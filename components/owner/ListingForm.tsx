import { ClientOnly } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { AmenityIcon } from "@/components/site/AmenityIcon";
import { AvailabilityCalendar } from "@/components/owner/AvailabilityCalendar";
import { LocationPicker } from "@/components/owner/LocationPicker";
import { PhotoUploader } from "@/components/owner/PhotoUploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AMENITIES, DIRECTIONS, type AmenityKey } from "@/data/houses";
import { formToRow, listingFormSchema, type ListingForm as ListingFormValues, type ListingRow } from "@/data/listing";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type FieldKey = keyof ListingFormValues;
type NumberKey = "distanceKm" | "pricePerNight" | "weekendPricePerNight" | "guests" | "bedrooms" | "areaM2" | "minNights" | "lat" | "lng";

const toNumber = (s: string) => {
  const t = s.replace(/\s/g, "").replace(",", ".");
  return t === "" ? Number.NaN : Number(t);
};

function Field({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id?: string;
  label: string;
  hint?: string;
  error?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)} data-field-error={error ? "true" : undefined}>
      <Label htmlFor={id}>
        {label} {hint && <span className="font-normal text-muted-foreground">— {hint}</span>}
      </Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[16rem_1fr]">
      <div>
        <h2 className="text-2xl">{title}</h2>
        {text && <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>}
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}

export function ListingForm({
  userId,
  initial,
  listingId,
  onSaved,
}: {
  userId: string;
  initial?: ListingRow;
  listingId?: string;
  onSaved: () => void;
}) {
  const [text, setText] = useState({
    title: initial?.title ?? "",
    town: initial?.town ?? "",
    description: initial?.description ?? "",
  });
  const [direction, setDirection] = useState(initial?.direction ?? "");
  const [nums, setNums] = useState<Record<NumberKey, string>>({
    distanceKm: initial ? String(initial.distance_km) : "",
    pricePerNight: initial ? String(initial.price_per_night) : "",
    weekendPricePerNight: initial?.weekend_price_per_night != null ? String(initial.weekend_price_per_night) : "",
    guests: initial ? String(initial.guests) : "",
    bedrooms: initial ? String(initial.bedrooms) : "",
    areaM2: initial ? String(initial.area_m2) : "",
    minNights: initial ? String(initial.min_nights) : "1",
    lat: initial?.lat != null ? String(initial.lat) : "",
    lng: initial?.lng != null ? String(initial.lng) : "",
  });
  const [amenities, setAmenities] = useState<string[]>(initial?.amenities ?? []);
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);
  const [dates, setDates] = useState<string[]>(initial?.available_dates ?? []);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const num = (k: NumberKey) => ({
    id: `listing-${k}`,
    value: nums[k],
    inputMode: k === "lat" || k === "lng" ? ("decimal" as const) : ("numeric" as const),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setNums((s) => ({ ...s, [k]: e.target.value })),
    className: "h-11 rounded-xl",
    "aria-invalid": errors[k] ? true : undefined,
  });

  const latN = toNumber(nums.lat);
  const lngN = toNumber(nums.lng);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = listingFormSchema.safeParse({
      ...text,
      direction,
      distanceKm: toNumber(nums.distanceKm),
      pricePerNight: toNumber(nums.pricePerNight),
      weekendPricePerNight: nums.weekendPricePerNight.trim() ? toNumber(nums.weekendPricePerNight) : null,
      guests: toNumber(nums.guests),
      bedrooms: toNumber(nums.bedrooms),
      areaM2: toNumber(nums.areaM2),
      minNights: toNumber(nums.minNights),
      lat: latN,
      lng: lngN,
      amenities,
      photos,
      availableDates: dates,
    });
    if (!parsed.success) {
      const next: Partial<Record<FieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as FieldKey | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      setFormError("Проверьте отмеченные поля");
      requestAnimationFrame(() =>
        document.querySelector("[data-field-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const row = formToRow(parsed.data);
      const { error } = listingId
        ? await supabase.from("listings").update(row).eq("id", listingId).eq("owner_id", userId)
        : await supabase.from("listings").insert({ ...row, owner_id: userId });
      if (error) {
        console.error("saving house failed", error);
        setFormError("Не удалось сохранить дом. Попробуйте ещё раз");
        return;
      }
      onSaved();
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Дом для сдачи">
      <Section title="О доме" text="Так дом будет называться в каталоге.">
        <Field id="listing-title" label="Название" error={errors.title}>
          <Input
            id="listing-title"
            value={text.title}
            onChange={(e) => setText((s) => ({ ...s, title: e.target.value }))}
            maxLength={100}
            placeholder="Например: Дом с баней у озера"
            className="h-11 rounded-xl"
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="listing-town" label="Населённый пункт" error={errors.town}>
            <Input
              id="listing-town"
              value={text.town}
              onChange={(e) => setText((s) => ({ ...s, town: e.target.value }))}
              maxLength={80}
              placeholder="Истра"
              className="h-11 rounded-xl"
            />
          </Field>
          <Field id="listing-direction" label="Направление" error={errors.direction}>
            <Select value={direction} onValueChange={setDirection}>
              <SelectTrigger id="listing-direction" className="h-11 w-full rounded-xl">
                <SelectValue placeholder="Выберите шоссе" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {DIRECTIONS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field id="listing-description" label="Описание" error={errors.description}>
          <Textarea
            id="listing-description"
            value={text.description}
            onChange={(e) => setText((s) => ({ ...s, description: e.target.value }))}
            maxLength={3000}
            rows={6}
            placeholder="Что есть в доме, как устроен участок, что рядом, правила проживания"
            className="rounded-xl"
          />
        </Field>
      </Section>

      <Section title="Цена и гости">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field id="listing-pricePerNight" label="Цена за сутки, ₽" error={errors.pricePerNight}>
            <Input {...num("pricePerNight")} placeholder="25 000" />
          </Field>
          <Field id="listing-weekendPricePerNight" label="Выходные, ₽ / сутки" error={errors.weekendPricePerNight}>
            <Input {...num("weekendPricePerNight")} placeholder="Как обычная цена" />
            <p className="text-sm text-muted-foreground">С пятницы по воскресенье: ночи пятницы и субботы. Необязательно.</p>
          </Field>
          <Field id="listing-guests" label="Гостей, до" error={errors.guests}>
            <Input {...num("guests")} placeholder="10" />
          </Field>
          <Field id="listing-minNights" label="Минимум суток" error={errors.minNights}>
            <Input {...num("minNights")} />
          </Field>
          <Field id="listing-bedrooms" label="Спален" error={errors.bedrooms}>
            <Input {...num("bedrooms")} placeholder="3" />
          </Field>
          <Field id="listing-areaM2" label="Площадь, м²" error={errors.areaM2}>
            <Input {...num("areaM2")} placeholder="150" />
          </Field>
          <Field id="listing-distanceKm" label="От МКАД, км" error={errors.distanceKm}>
            <Input {...num("distanceKm")} placeholder="40" />
          </Field>
        </div>
      </Section>

      <Section title="Развлечения" text="Отметьте всё, что есть у дома — по этому гости ищут в каталоге.">
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((a) => {
            const on = amenities.includes(a.key);
            return (
              <button
                key={a.key}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setAmenities((s) => (on ? s.filter((k) => k !== a.key) : [...s, a.key as AmenityKey]))
                }
                className={cn(
                  "flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors",
                  on ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary",
                )}
              >
                <AmenityIcon amenity={a.key} className="size-4" />
                {a.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Фото">
        <PhotoUploader userId={userId} value={photos} onChange={setPhotos} />
        {errors.photos && <p className="text-sm text-destructive" data-field-error="true">{errors.photos}</p>}
      </Section>

      <Section
        title="Свободные даты"
        text="Отметьте ночи, на которые дом можно снять. Остальные дни гости выбрать не смогут."
      >
        <AvailabilityCalendar value={dates} onChange={setDates} />
        {errors.availableDates && (
          <p className="text-sm text-destructive" data-field-error="true">
            {errors.availableDates}
          </p>
        )}
      </Section>

      <Section title="Где находится" text="Нажмите на карту или перетащите точку. Гости увидят дом на карте каталога.">
        <ClientOnly fallback={<div className="h-80 rounded-2xl bg-muted md:h-96" />}>
          <LocationPicker
            lat={Number.isFinite(latN) ? latN : null}
            lng={Number.isFinite(lngN) ? lngN : null}
            onChange={(p) => setNums((s) => ({ ...s, lat: String(p.lat), lng: String(p.lng) }))}
          />
        </ClientOnly>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="listing-lat" label="Широта" error={errors.lat}>
            <Input {...num("lat")} placeholder="55.751244" />
          </Field>
          <Field id="listing-lng" label="Долгота" error={errors.lng}>
            <Input {...num("lng")} placeholder="37.618423" />
          </Field>
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 border-t bg-background/95 px-4 py-4 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0">
        {formError && (
          <p className="mb-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
            {formError}
          </p>
        )}
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <Button type="submit" size="xl" disabled={pending} className="md:min-w-64">
            {pending && <Loader2 className="animate-spin" />}
            {listingId ? "Сохранить и отправить на проверку" : "Отправить на проверку"}
          </Button>
          <p className="text-sm text-muted-foreground">
            {listingId
              ? "После изменения описания, цены или фото менеджер проверит дом заново. Изменение только дат публикуется сразу."
              : "Менеджер проверит объявление, и дом появится в каталоге."}
          </p>
        </div>
      </div>
    </form>
  );
}
