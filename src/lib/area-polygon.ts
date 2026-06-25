// Google's Places API only returns a rectangular viewport for an area, never its
// real boundary. To embrace the true shape of a quartier/ville we fetch the
// administrative polygon from OpenStreetMap (Nominatim, polygon_geojson=1) and
// hand it to Algolia as `insidePolygon`. Falls back to the bounding box upstream
// when this returns null (no match, network error, too few points).

export interface AreaRing {
  // [lat, lng] pairs forming the outer ring.
  points: [number, number][];
  source: string;
}

// GeoJSON positions are [lng, lat]; geometry nesting depth varies by type.
type Position = number[];

type GeoJSONGeometry =
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] }
  | { type: "Point"; coordinates: Position }
  | { type: "LineString"; coordinates: Position[] };

interface NominatimResult {
  category?: string;
  type?: string;
  geojson?: GeoJSONGeometry;
}

// Cap the ring so the Algolia payload (and the query) stays light.
const MAX_POINTS = 80;

function downsample(ring: [number, number][]): [number, number][] {
  if (ring.length <= MAX_POINTS) return ring;
  const stride = Math.ceil(ring.length / MAX_POINTS);
  const out = ring.filter((_, i) => i % stride === 0);
  // Keep the ring closed.
  if (out[0] && out[out.length - 1] && out[0].join() !== out[out.length - 1].join()) {
    out.push(out[0]);
  }
  return out;
}

// Largest outer ring across a (Multi)Polygon, converted to [lat, lng].
function ringFromGeoJSON(geo: GeoJSONGeometry | undefined): [number, number][] | null {
  const toLatLng = (coords: number[][]): [number, number][] =>
    coords.map(([lng, lat]) => [lat, lng]);

  if (geo?.type === "Polygon" && Array.isArray(geo.coordinates?.[0])) {
    return toLatLng(geo.coordinates[0]);
  }
  if (geo?.type === "MultiPolygon" && Array.isArray(geo.coordinates)) {
    let best: number[][] = [];
    for (const poly of geo.coordinates) {
      const outer = poly?.[0];
      if (Array.isArray(outer) && outer.length > best.length) best = outer;
    }
    return best.length ? toLatLng(best) : null;
  }
  return null;
}

// Only real area features qualify — this rejects the noise (tram platforms,
// houses, POIs) that OSM also returns for a neighbourhood query.
const AREA_CATEGORIES = new Set(["boundary", "place"]);

// Prefer an administrative boundary, then a place area, over anything else.
function areaScore(result: NominatimResult): number {
  if (result?.category === "boundary" && result?.type === "administrative") return 3;
  if (result?.category === "place") return 2;
  if (result?.category === "boundary") return 1;
  return 0;
}

export async function fetchAreaPolygon(query: string): Promise<AreaRing | null> {
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&polygon_geojson=1" +
    `&limit=10&countrycodes=fr&q=${encodeURIComponent(query)}`;

  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const data = (await res.json()) as NominatimResult[];

    // Keep only polygonal area features, best (admin boundary) first.
    const best = (Array.isArray(data) ? data : [])
      .filter(
        (r) =>
          (r.geojson?.type === "Polygon" || r.geojson?.type === "MultiPolygon") &&
          r.category != null &&
          AREA_CATEGORIES.has(r.category),
      )
      .sort((a, b) => areaScore(b) - areaScore(a))[0];

    const ring = best ? ringFromGeoJSON(best.geojson) : null;
    if (!ring || ring.length < 3) return null;
    return { points: downsample(ring), source: "OpenStreetMap" };
  } catch {
    return null;
  }
}
