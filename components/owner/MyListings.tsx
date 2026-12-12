import { useQuery } from "@tanstack/react-query";
import { ImageOff } from "lucide-react";

import { formatPrice } from "@/data/houses";
import { myListingsQuery, photoUrlsQuery } from "@/lib/owner-listings";

const STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "На проверке", className: "bg-amber-100 text-amber-900" },
  approved: { label: "В каталоге", className: "bg-emerald-100 text-emerald-900" },
  rejected: { label: "Отклонён", className: "bg-red-100 text-red-900" },
};

/** The owner's houses with their real cover photos (signed links from the private bucket). */
export function MyListings({ userId }: { userId: string }) {
  const { data: listings = [], isLoading } = useQuery(myListingsQuery(userId));
  const covers = listings.map((l) => l.photos[0]).filter((p): p is string => !!p);
  const { data: urls = {} } = useQuery(photoUrlsQuery(covers));

  if (isLoading || !listings.length) return null;

  return (
    <section className="mb-12">
      <h2 className="mb-5 text-2xl">Мои дома</h2>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((l) => {
          const cover = l.photos[0] ? urls[l.photos[0]] : undefined;
          const status = STATUS[l.status] ?? STATUS["pending"]!;
          return (
            <li key={l.id} className="overflow-hidden rounded-3xl bg-card shadow-soft">
              <div className="relative aspect-[4/3] bg-muted">
                {cover ? (
                  <img src={cover} alt={l.title} loading="lazy" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-muted-foreground">
                    <ImageOff className="size-8" aria-hidden />
                  </div>
                )}
                <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>
                  {status.label}
                </span>
              </div>
              <div className="space-y-1 p-4">
                <h3 className="truncate text-lg">{l.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {l.town} · {formatPrice(l.price_per_night)} за сутки · {l.photos.length} фото
                </p>
                {l.status === "rejected" && l.moderation_note && (
                  <p className="text-sm text-destructive">{l.moderation_note}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
