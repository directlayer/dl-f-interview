import { useEffect } from "react";
import { MapContainer, TileLayer, Circle, CircleMarker, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// Design-system primary (navy) for the radius circle + centre marker.
const PRIMARY = "#1E3A8A";

// Keep zoom to a small, predictable set (3 levels) so the tiles step rather
// than slide continuously as the visitor drags the radius slider. Auto/short
// radii stay close, the widest radius pulls back the furthest.
const DEFAULT_ZOOM = 12;
function zoomForRadius(radiusM: number | null): number {
  if (radiusM == null || radiusM <= 1000) return 13; // Auto + 1 km
  if (radiusM <= 10000) return 11; // 5–10 km
  return 9; // 20 km
}

function FrameView({ lat, lng, radiusM }: { lat: number; lng: number; radiusM: number | null }) {
  const map = useMap();
  // Pan/zoom with a very short animation so the step is felt but not laboured.
  useEffect(() => {
    map.setView([lat, lng], zoomForRadius(radiusM), { animate: true, duration: 0.2 });
  }, [lat, lng, radiusM, map]);
  // Redraw once the grid lays out the column (otherwise tiles render grey).
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

interface AddressRadiusMapProps {
  lat: number;
  lng: number;
  // Radius in metres, or null for the "Automatique" (no circle) mode.
  radiusM: number | null;
}

export default function AddressRadiusMap({ lat, lng, radiusM }: AddressRadiusMapProps) {
  return (
    <div className="search-geo-map">
      <MapContainer
        center={[lat, lng]}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        dragging={false}
        doubleClickZoom={false}
        style={{ width: "100%", height: "100%" }}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
        {radiusM && radiusM > 0 ? (
          <Circle
            center={[lat, lng]}
            radius={radiusM}
            pathOptions={{ color: PRIMARY, weight: 2, fillColor: PRIMARY, fillOpacity: 0.12 }}
          />
        ) : null}
        <CircleMarker
          center={[lat, lng]}
          radius={6}
          pathOptions={{ color: "#fff", weight: 2, fillColor: PRIMARY, fillOpacity: 1 }}
        />
        <FrameView lat={lat} lng={lng} radiusM={radiusM} />
      </MapContainer>
    </div>
  );
}
