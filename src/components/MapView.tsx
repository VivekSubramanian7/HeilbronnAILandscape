"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Hit } from "@/lib/search";

export default function MapView({ hits, unmappedLabel }: { hits: Hit[]; unmappedLabel: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { scrollWheelZoom: false }).setView([49.145, 9.218], 14);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    // One marker per provider, listing its matching offers.
    const byProvider = new Map<string, Hit[]>();
    for (const h of hits) if (h.provider.lat != null) byProvider.set(h.provider.id, [...(byProvider.get(h.provider.id) ?? []), h]);
    const points: L.LatLngExpression[] = [];
    for (const group of byProvider.values()) {
      const p = group[0].provider;
      const ll: L.LatLngExpression = [p.lat!, p.lng!];
      points.push(ll);
      const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
      L.circleMarker(ll, { radius: 9, color: "#245a3a", fillColor: "#3a7d52", fillOpacity: 0.85, weight: 2 })
        .bindPopup(
          `<strong>${esc(p.name)}</strong><br><small>${esc(p.address ?? "")}</small><ul style="margin:6px 0 0;padding-left:16px">` +
            group.map((h) => `<li>${esc(h.offer.title)}</li>`).join("") + `</ul>`,
        )
        .addTo(layer.current);
    }
    if (points.length) map.current.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
  }, [hits]);

  const unmapped = new Set(hits.filter((h) => h.provider.lat == null).map((h) => h.provider.name));
  return (
    <div>
      <div ref={el} className="isolate h-[460px] w-full rounded-xl border" />
      {unmapped.size > 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          {unmappedLabel}: {[...unmapped].join(", ")}.
        </p>
      )}
    </div>
  );
}
