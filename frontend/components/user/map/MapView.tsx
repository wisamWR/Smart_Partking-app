"use client";
import "leaflet/dist/leaflet.css";
import { useCallback, useState } from "react";
import { Map as LeafletMap, TileLayer } from "leaflet";
import AnchoredCards from "./AnchoredCards";
import MapZoomControls from "./MapZoomControls";
import ZonesPanel from "./ZonesPanel";
import AvailabilityLegend from "./AvailabilityLegend";
import MapStatusBar from "./MapStatusBar";

// Universitas Dian Nuswantoro (UDINUS) Semarang - main campus.
const UDINUS_CENTER: [number, number] = [-6.9832, 110.4096];

export default function MapView() {
  const [map, setMap] = useState<LeafletMap | null>(null);

  // Must keep the same identity between renders: React re-runs a changed ref
  // callback, which would destroy the map and build a new one.
  const attachMap = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;

    const instance = new LeafletMap(node, {
      center: UDINUS_CENTER,
      zoom: 16,
      scrollWheelZoom: true,
      zoomControl: false,
    });
    new TileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(instance);
    setMap(instance);

    return () => {
      instance.remove();
      setMap(null);
    };
  }, []);

  return (
    <div className="absolute inset-0">
      <div ref={attachMap} className="absolute inset-0 h-full w-full z-0" />

      {/* Overlay layer - rendered OUTSIDE the leaflet container so it is immune
          to Leaflet pane z-index and zoom transforms. Positioned over the map. */}
      {map && (
        <div className="absolute inset-0 z-[500] pointer-events-none">
          <AnchoredCards map={map} />
          <MapZoomControls map={map} />
          <ZonesPanel />
          <AvailabilityLegend />
          <MapStatusBar />
        </div>
      )}
    </div>
  );
}
