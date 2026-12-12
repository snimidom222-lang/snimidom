import { Link } from "@tanstack/react-router";
import { BedDouble, MapPin, Star, Users } from "lucide-react";

import { AmenityIcon } from "@/components/site/AmenityIcon";
import { amenityLabel, formatPrice, type House } from "@/data/houses";

export function HouseCard({ house }: { house: House }) {
  return (
    <Link
      to="/houses/$id"
      params={{ id: house.id }}
      className="group flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={house.images[0]}
          alt={house.title}
          loading="lazy"
          width={1280}
          height={896}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-xs font-medium backdrop-blur">
          {house.rating === null ? (
            "Новый"
          ) : (
            <>
              <Star className="size-3.5 fill-primary text-primary" aria-hidden />
              {house.rating.toFixed(1)}
              <span className="text-muted-foreground">· {house.reviews}</span>
            </>
          )}
        </div>
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          {house.amenities.slice(0, 5).map((a) => (
            <span
              key={a}
              title={amenityLabel(a)}
              className="flex size-8 items-center justify-center rounded-full bg-card/90 text-forest backdrop-blur"
            >
              <AmenityIcon amenity={a} className="size-4" />
              <span className="sr-only">{amenityLabel(a)}</span>
            </span>
          ))}
          {house.amenities.length > 5 && (
            <span className="flex size-8 items-center justify-center rounded-full bg-card/90 text-xs font-medium text-forest backdrop-blur">
              +{house.amenities.length - 5}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="flex items-center gap-1 text-xs uppercase tracking-wider text-muted-foreground">
            <MapPin className="size-3.5" aria-hidden />
            {house.town}
            {house.distanceKm > 0 && <> · {house.distanceKm} км от МКАД</>}
          </p>
          <h3 className="mt-1.5 text-2xl leading-tight">{house.title}</h3>
        </div>
        <div className="flex gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Users className="size-4" aria-hidden /> до {house.guests}
          </span>
          <span className="flex items-center gap-1.5">
            <BedDouble className="size-4" aria-hidden /> {house.bedrooms} спальни
          </span>
        </div>
        <div className="mt-auto flex items-baseline justify-between border-t pt-3">
          <span className="text-lg font-semibold text-foreground">
            {formatPrice(house.pricePerNight)}
          </span>
          <span className="text-sm text-muted-foreground">за сутки · будни</span>
        </div>
      </div>
    </Link>
  );
}
