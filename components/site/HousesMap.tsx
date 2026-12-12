/// <reference types="google.maps" />
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { formatPrice, type House } from "@/data/houses";
import { loadGoogleMaps } from "@/lib/google-maps";
import { cn } from "@/lib/utils";

// Google Maps needs literal colors; these mirror the terracotta/sage/cream tokens.
const MAP_COLORS = {
  marker: "#c4654a",
  markerActive: "#4a6741",
  label: "#fffaf2",
  land: "#f4efe6",
  water: "#b9cfc4",
  park: "#d7e2cc",
  road: "#ffffff",
  text: "#5d6a58",
};

const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { elementType: "geometry", stylers: [{ color: MAP_COLORS.land }] },
  { elementType: "labels.text.fill", stylers: [{ color: MAP_COLORS.text }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: MAP_COLORS.water }] },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: MAP_COLORS.park }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: MAP_COLORS.road }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
];

function shortPrice(n: number) {
  return `${Math.round(n / 1000)}к`;
}

export function HousesMap({
  houses,
  className,
  zoom,
}: {
  houses: House[];
  className?: string;
  zoom?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        mapRef.current = new maps.Map(containerRef.current, {
          center: { lat: 55.75, lng: 37.62 },
          zoom: zoom ?? 8,
          clickableIcons: false,
          styles: MAP_STYLES,
          disableDefaultUI: true,
          zoomControl: true,
          fullscreenControl: true,
          gestureHandling: "cooperative",
        });
        infoRef.current = new maps.InfoWindow();
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("Не удалось загрузить карту. Попробуйте обновить страницу.");
      });
    return () => {
      cancelled = true;
    };
  }, [zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const bounds = new google.maps.LatLngBounds();
    const placed = houses.filter(
      (h): h is House & { lat: number; lng: number } => h.lat !== null && h.lng !== null,
    );
    placed.forEach((house) => {
      const marker = new google.maps.Marker({
        map,
        position: { lat: house.lat, lng: house.lng },
        title: house.title,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 17,
          fillColor: MAP_COLORS.marker,
          fillOpacity: 1,
          strokeColor: MAP_COLORS.label,
          strokeWeight: 2,
        },
        label: {
          text: shortPrice(house.pricePerNight),
          color: MAP_COLORS.label,
          fontSize: "11px",
          fontWeight: "600",
        },
      });
      marker.addListener("click", () => {
        const el = document.createElement("div");
        el.style.cssText = "width:220px;font-family:Onest,sans-serif;cursor:pointer";
        const img = document.createElement("img");
        img.src = house.images[0] ?? "";
        img.alt = house.title;
        img.style.cssText = "width:100%;height:120px;object-fit:cover;border-radius:10px";
        const title = document.createElement("div");
        title.textContent = house.title;
        title.style.cssText = "font-weight:600;font-size:14px;margin-top:8px";
        const meta = document.createElement("div");
        meta.textContent = `${house.town} · до ${house.guests} гостей`;
        meta.style.cssText = "font-size:12px;color:#6b6b6b;margin-top:2px";
        const price = document.createElement("div");
        price.textContent = `${formatPrice(house.pricePerNight)} / сутки →`;
        price.style.cssText = `font-size:13px;font-weight:600;color:${MAP_COLORS.marker};margin-top:6px`;
        el.append(img, title, meta, price);
        el.addEventListener("click", () => {
          void navigateRef.current({ to: "/houses/$id", params: { id: house.id } });
        });
        infoRef.current?.setContent(el);
        infoRef.current?.open({ map, anchor: marker });
      });
      markersRef.current.push(marker);
      bounds.extend({ lat: house.lat, lng: house.lng });
    });

    if (placed.length > 1) {
      map.fitBounds(bounds, 48);
    } else if (placed.length === 1 && placed[0]) {
      map.setCenter({ lat: placed[0].lat, lng: placed[0].lng });
      map.setZoom(zoom ?? 11);
    }
  }, [ready, houses, zoom]);

  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-muted", className)}>
      <div ref={containerRef} className="absolute inset-0" />
      {!ready && !error && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          Загружаем карту…
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
          {error}
        </div>
      )}
    </div>
  );
}
