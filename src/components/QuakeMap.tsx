// =====================================================================
// THE MAP ITSELF (Leaflet). A Client Component: maps are interactive
// (drag, zoom, click) and Leaflet needs the browser's `window`.
//
// Don't import this file directly! Import QuakeMapLoader instead, which
// makes sure this code never runs on the server (where `window` doesn't
// exist and Leaflet would crash).
// =====================================================================
"use client";

import "leaflet/dist/leaflet.css"; // Leaflet's own styles (tiles, zoom buttons)
import { Circle, CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { Earthquake } from "@/lib/earthquakes";

type Props = {
  center: { lat: number; lon: number };
  centerLabel: string;    // "Ghandruk", "you", "Kathmandu"
  quakes: Earthquake[];
};

// Bigger quake → bigger dot. Magnitude 4 → 12 px, magnitude 6 → 18 px.
function radiusFor(magnitude: number): number {
  return magnitude * 3;
}

export default function QuakeMap({ center, centerLabel, quakes }: Props) {
  // Leaflet wants positions as [latitude, longitude] pairs.
  const centerPosition: [number, number] = [center.lat, center.lon];

  return (
    // MapContainer needs a fixed height, or it collapses to 0 px tall.
    <MapContainer center={centerPosition} zoom={5} scrollWheelZoom={false} className="h-80 w-full rounded-lg">
      {/* The map images ("tiles") come from OpenStreetMap. Their usage
          policy REQUIRES this attribution text to be visible. */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Dashed ring = the 500 km search area. Radius is in METRES. */}
      <Circle center={centerPosition} radius={500_000} pathOptions={{ color: "gray", dashArray: "6", fill: false, weight: 1 }} />

      {/* Blue dot = the chosen place. */}
      <CircleMarker center={centerPosition} radius={7} pathOptions={{ color: "white", fillColor: "#2563eb", fillOpacity: 1, weight: 2 }}>
        <Popup>{centerLabel === "you" ? "You are here" : centerLabel}</Popup>
      </CircleMarker>

      {
    
        quakes.map((quake) => (
          <CircleMarker
            key={quake.id}
            center={[quake.lat, quake.lon]}
            radius={radiusFor(quake.magnitude)}
            pathOptions={{ color: "#dc2626", fillOpacity: 0.5 }}
          >
            <Popup>
              M{quake.magnitude.toFixed(1)}: {quake.place}
            </Popup> 
          </CircleMarker>
        ))
      }
    </MapContainer>
  );
}
