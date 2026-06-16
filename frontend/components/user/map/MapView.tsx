'use client';
import 'leaflet/dist/leaflet.css';
import { useState } from 'react';
import type { Map as LeafletMap } from 'leaflet';
import { MapContainer, TileLayer } from 'react-leaflet';
import AnchoredCards from './AnchoredCards';
import MapZoomControls from './MapZoomControls';
import ZonesPanel from './ZonesPanel';
import AvailabilityLegend from './AvailabilityLegend';
import MapStatusBar from './MapStatusBar';

// Universitas Dian Nuswantoro (UDINUS) Semarang — main campus.
const UDINUS_CENTER: [number, number] = [-6.9832, 110.4096];

export default function MapView() {
  const [map, setMap] = useState<LeafletMap | null>(null);

  return (
    <div className="absolute inset-0">
      <MapContainer
        center={UDINUS_CENTER}
        zoom={16}
        scrollWheelZoom
        zoomControl={false}
        ref={setMap}
        className="absolute inset-0 h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
      </MapContainer>

      {/* Overlay layer — rendered OUTSIDE the leaflet container so it is immune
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
