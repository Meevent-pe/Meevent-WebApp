"use client";

import { ExternalLink, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { loadGoogleMaps } from "@/features/events/lib/google-maps-loader";
import type { GoogleAdvancedMarker } from "@/features/events/types/google-maps.types";
import { cn } from "@/shared/lib/utils";

const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "";

export function EventLocationPreview({
    latitude,
    longitude,
    address,
    interactive = false,
    className,
}: {
    latitude?: number | null;
    longitude?: number | null;
    address?: string | null;
    interactive?: boolean;
    className?: string;
}) {
    const mapRef = useRef<HTMLDivElement>(null);
    const [status, setStatus] = useState(apiKey && mapId ? "loading" : "fallback");
    const hasCoordinates = latitude != null && longitude != null;
    const query = (hasCoordinates ? `${latitude},${longitude}` : address?.trim()) ?? "";

    useEffect(() => {
        const element = mapRef.current;
        if (!element || !apiKey || !mapId || !query) return;

        let cancelled = false;
        let pin: GoogleAdvancedMarker | undefined;

        async function showMap(host: HTMLDivElement) {
            try {
                const { maps } = await loadGoogleMaps(apiKey);
                const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([
                    maps.importLibrary("maps"),
                    maps.importLibrary("marker"),
                ]);
                if (cancelled) return;

                let center;
                if (hasCoordinates) {
                    center = { lat: latitude, lng: longitude };
                } else {
                    const { Geocoder } = await maps.importLibrary("geocoding");
                    if (cancelled) return;
                    const { results } = await new Geocoder().geocode({
                        address: query,
                        componentRestrictions: { country: "PE" },
                    });
                    if (cancelled) return;
                    // A partial match could put the pin on a different venue.
                    const result = results[0];
                    if (!result || result.partial_match) {
                        setStatus("fallback");
                        return;
                    }
                    const location = result.geometry.location;
                    center = { lat: location.lat(), lng: location.lng() };
                }
                const map = new Map(host, {
                    center,
                    zoom: 15,
                    mapId,
                    disableDefaultUI: true,
                    gestureHandling: interactive ? "cooperative" : "none",
                    keyboardShortcuts: interactive,
                    zoomControl: interactive,
                });
                pin = new AdvancedMarkerElement({ map, position: center });
                setStatus("ready");
            } catch {
                if (!cancelled) setStatus("fallback");
            }
        }

        void showMap(element);
        return () => {
            cancelled = true;
            if (pin) pin.map = null;
        };
    }, [hasCoordinates, interactive, latitude, longitude, query]);

    if (!query) return null;

    return (
        <div
            className={cn(
                "relative h-28 overflow-hidden rounded-sm border border-neutral-200 bg-neutral-100",
                className
            )}
        >
            <div
                ref={mapRef}
                className="h-full w-full"
                aria-label="Mapa de referencia del evento"
            />
            {status === "loading" && (
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-neutral-100 motion-safe:animate-pulse"
                />
            )}
            {status === "fallback" && (
                <a
                    href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query })}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 flex items-center justify-center gap-2 px-2 text-center text-xs font-medium text-neutral-700 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                    <MapPin className="size-4 shrink-0" aria-hidden="true" />
                    Ver en Google Maps
                    <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                </a>
            )}
        </div>
    );
}
