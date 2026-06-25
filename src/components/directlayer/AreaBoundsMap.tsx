import { useEffect } from "react";
import { MapContainer, TileLayer, Rectangle, Polygon, useMap } from "react-leaflet";
import type { LatLngBoundsExpression, LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

// Design-system primary (navy) for the area boundary polygon.
const PRIMARY = "#1E3A8A";

function FitView({ bounds }: { bounds: LatLngBoundsExpression }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(bounds, { padding: [18, 18] });
  }, [bounds, map]);
  // Redraw once the grid/flex lays out the column (otherwise tiles render grey).
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

interface AreaBoundsMapProps {
  north: number;
  south: number;
  east: number;
  west: number;
  // Real boundary ring ([lat, lng] pairs). When present it's drawn instead of
  // the bounding-box rectangle.
  ring?: [number, number][] | null;
}

// Renders an area's geometry — the real OSM polygon when available, otherwise
// the Google viewport rectangle (the exact shape sent to Algolia).
export default function AreaBoundsMap({ north, south, east, west, ring }: AreaBoundsMapProps) {
  const boxBounds: LatLngBoundsExpression = [
    [south, west],
    [north, east],
  ];
  const fitBounds: LatLngBoundsExpression = ring && ring.length >= 3 ? ring : boxBounds;
  const style = { color: PRIMARY, weight: 2, fillColor: PRIMARY, fillOpacity: 0.12 };

  return (
    <div className="search-geo-map">
      <MapContainer
        center={[(north + south) / 2, (east + west) / 2]}
        zoom={12}
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        dragging={false}
        doubleClickZoom={false}
        style={{ width: "100%", height: "100%" }}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
        {ring && ring.length >= 3 ? (
          <Polygon positions={ring as LatLngExpression[]} pathOptions={style} />
        ) : (
          <Rectangle bounds={boxBounds} pathOptions={style} />
        )}
        <FitView bounds={fitBounds} />
      </MapContainer>
    </div>
  );
}
