/// <reference types="google.maps" />
import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { loadGoogleMaps } from "@/lib/google-maps";

// Google Maps needs a literal color; mirrors the terracotta token.
const MARKER_COLOR = "#c4654a";
const MOSCOW = { lat: 55.75, lng: 37.62 };

/** Click (or drag the pin) to set the house location. Render inside <ClientOnly>. */
export function LocationPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number | null;
  lng: number | null;
  onChange: (point: { lat: number; lng: number }) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        const map = new maps.Map(containerRef.current, {
          center: MOSCOW,
          zoom: 8,
          clickableIcons: false,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: true,
          mapTypeControlOptions: { mapTypeIds: ["roadmap", "hybrid"] },
          gestureHandling: "greedy",
          draggableCursor: "crosshair",
        });
        const marker = new maps.Marker({
          draggable: true,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: MARKER_COLOR,
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3,
          },
        });
        const emit = (p: google.maps.LatLng | null | undefined) => {
          if (!p) return;
          onChangeRef.current({ lat: Number(p.lat().toFixed(6)), lng: Number(p.lng().toFixed(6)) });
        };
        map.addListener("click", (e: google.maps.MapMouseEvent) => emit(e.latLng));
        marker.addListener("dragend", (e: google.maps.MapMouseEvent) => emit(e.latLng));
        mapRef.current = map;
        markerRef.current = marker;
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("Карта не загрузилась — укажите широту и долготу вручную.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the pin in sync with typed coordinates.
  const centeredOnce = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!ready || !map || !marker) return;
    if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      marker.setMap(null);
      return;
    }
    marker.setPosition({ lat, lng });
    marker.setMap(map);
    if (!centeredOnce.current) {
      centeredOnce.current = true;
      map.setCenter({ lat, lng });
      map.setZoom(12);
    }
  }, [ready, lat, lng]);

  return (
    <div className="relative h-80 overflow-hidden rounded-2xl border bg-muted md:h-96">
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
      {ready && (lat === null || lng === null) && (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
          <span className="flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-xs font-medium shadow">
            <MapPin className="size-3.5 text-primary" aria-hidden /> Нажмите на карту, где стоит дом
          </span>
        </div>
      )}
    </div>
  );
}
