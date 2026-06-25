import { useRef, useState, type ReactNode } from "react";
import type { Hit } from "instantsearch.js";
import { Icons } from "./icons";
import type { PriceUnit } from "./FilterDrawer";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

function timeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  if (mins < 60) return `il y a ${mins}m`;
  if (hours < 24) return `il y a ${hours}h`;
  if (days < 7) return `il y a ${days}j`;
  if (weeks < 5) return `il y a ${weeks} sem.`;
  return `il y a ${months} mois`;
}

export const CATEGORY_LABELS: Record<string, string> = {
  // Legacy/demo keys
  office: "Bureau",
  retail: "Local commercial",
  industrial: "Entrepôt / Activités",
  residential: "Résidentiel",
  garage: "Parking",
  other: "Autre",
  // Live index (prod_units) category values
  misc: "Divers",
  premises: "Local commercial",
  shop: "Commerce",
  parking: "Parking",
  house: "Maison",
  flat: "Appartement",
  meeting_room: "Salle de réunion",
  land: "Terrain",
  block: "Immeuble",
  unknown: "Autre",
};

// Plural form of each category, used in count lines (e.g. "4 000+ bureaux").
export const CATEGORY_LABELS_PLURAL: Record<string, string> = {
  // Legacy/demo keys
  office: "Bureaux",
  retail: "Locaux commerciaux",
  industrial: "Entrepôts / Activités",
  residential: "Biens résidentiels",
  garage: "Parkings",
  other: "Autres",
  // Live index (prod_units) category values
  misc: "Divers",
  premises: "Locaux commerciaux",
  shop: "Commerces",
  parking: "Parkings",
  house: "Maisons",
  flat: "Appartements",
  meeting_room: "Salles de réunion",
  land: "Terrains",
  block: "Immeubles",
  unknown: "Autres",
};

// Fixed display order for the category facet (independent of result counts).
export const CATEGORY_ORDER = [
  "office", "premises", "shop", "meeting_room",
  "house", "flat", "block", "land", "parking",
  "misc", "unknown",
];

// Category facet is split into labelled buckets. Any value not listed here is
// appended to the last bucket so nothing is silently dropped.
export const CATEGORY_GROUPS: { label: string; slugs: string[] }[] = [
  { label: "Pro", slugs: ["office", "meeting_room", "shop", "premises"] },
  { label: "Résidentiel", slugs: ["flat", "house"] },
  { label: "Autre", slugs: ["block", "land", "parking"] },
];

// Per-category icon for facet rows and badges. Falls back to a neutral glyph.
export const CATEGORY_ICONS: Record<string, (s?: number) => ReactNode> = {
  office: Icons.building,
  retail: Icons.store,
  industrial: Icons.boxes,
  residential: Icons.home,
  garage: Icons.parking,
  misc: Icons.package,
  premises: Icons.store,
  shop: Icons.shoppingBag,
  parking: Icons.parking,
  house: Icons.home,
  flat: Icons.buildingApt,
  meeting_room: Icons.users2,
  land: Icons.trees,
  block: Icons.building,
  unknown: Icons.package,
};

export const categoryIcon = (value: string, size = 14): ReactNode =>
  (CATEGORY_ICONS[value] ?? Icons.package)(size);

export const TRANSACTION_LABELS: Record<string, string> = {
  rental: "Location",
  sale: "Vente",
};

const METRO_BY_ARR: Record<string, string[]> = {
  "1": ["1", "7"], "2": ["3", "8"], "3": ["8", "11"], "4": ["1", "7"],
  "5": ["10", "7"], "6": ["4", "10"], "7": ["8", "13"], "8": ["1", "9"],
  "9": ["7", "9"], "10": ["4", "5"], "11": ["9", "11"], "12": ["1", "8"],
  "13": ["6", "14"], "14": ["4", "6"], "15": ["8", "12"], "16": ["6", "9"],
  "17": ["2", "13"], "18": ["2", "12"], "19": ["5", "7"], "20": ["3", "11"],
};

const METRO_COLORS: Record<string, { bg: string; fg: string }> = {
  "1": { bg: "#FFCD00", fg: "#000" }, "2": { bg: "#003CA6", fg: "#fff" },
  "3": { bg: "#837902", fg: "#fff" }, "4": { bg: "#CF009E", fg: "#fff" },
  "5": { bg: "#FF7E2E", fg: "#fff" }, "6": { bg: "#6ECA97", fg: "#000" },
  "7": { bg: "#FA9ABA", fg: "#000" }, "8": { bg: "#E19BDF", fg: "#000" },
  "9": { bg: "#B6BD00", fg: "#000" }, "10": { bg: "#C9910D", fg: "#fff" },
  "11": { bg: "#704B1C", fg: "#fff" }, "12": { bg: "#007852", fg: "#fff" },
  "13": { bg: "#6EC4E8", fg: "#000" }, "14": { bg: "#62259D", fg: "#fff" },
};

export interface AlgoliaUnit {
  objectID: string;
  name: string;
  description: string;
  category: string;
  location: {
    address: string;
    city: string;
    postal_code: string;
    neighborhoods: string[];
  };
  surface_m2: number;
  rent_monthly_cents: number;
  price_cents: number;
  transaction_types: string[];
  statuses: string[];
  picture_urls: string[];
  main_picture_url: string;
  sources: string[];
  energy_grade: string;
  is_furnished: boolean;
  is_new: boolean;
  is_surface_estimated: boolean;
  is_nb_desk_estimated: boolean;
  nb_desks: number;
}

export type AlgoliaUnitHit = Hit<AlgoliaUnit>;

// Sparkle marker shown next to a surface / desk-count value that DirectLayer
// estimated rather than read straight from the source listing.
function EstimatedSparkle() {
  return (
    <svg
      className="prop-card-cap-sparkle"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path
        d="M8 15C12.8747 15 15 12.949 15 8C15 12.949 17.1104 15 22 15C17.1104 15 15 17.1104 15 22C15 17.1104 12.8747 15 8 15Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M2 6.5C5.13376 6.5 6.5 5.18153 6.5 2C6.5 5.18153 7.85669 6.5 11 6.5C7.85669 6.5 6.5 7.85669 6.5 11C6.5 7.85669 5.13376 6.5 2 6.5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function arrFromPostal(postal: string): string {
  const n = parseInt(postal ?? "0") - 75000;
  return n >= 1 && n <= 20 ? String(n) : "";
}

// Algolia fills `_rankingInfo.matchedGeoLocation.distance` (exact metres) and
// `_rankingInfo.geoDistance` (bucketed by aroundPrecision) when getRankingInfo
// is on and the query is geo-located (aroundLatLng). Shown only then.
interface RankingInfo {
  matchedGeoLocation?: { distance?: number };
  geoDistance?: number;
}

function formatDistance(metres?: number): string | null {
  if (metres == null || !Number.isFinite(metres)) return null;
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  const km = metres / 1000;
  return `${km.toLocaleString("fr-FR", { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

interface HitDates {
  iso: string; // the date shown inline (prefers "updated")
  isUpdate: boolean;
  createdIso: string | null;
  updatedIso: string | null;
}

// Live records may or may not carry timestamps. Prefer an "updated" field,
// fall back to a "created" one, and if neither exists derive a stable demo age
// from the objectID so the card always shows a plausible "il y a …".
function hitDates(hit: AlgoliaUnit & Record<string, unknown>): HitDates {
  const toIso = (v: unknown): string | null => {
    if (v == null) return null;
    if (typeof v === "number") {
      const ms = v < 1e12 ? v * 1000 : v; // seconds vs milliseconds
      return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
    }
    if (typeof v === "string") {
      const t = Date.parse(v);
      return Number.isNaN(t) ? null : new Date(t).toISOString();
    }
    return null;
  };

  const updatedIso = toIso(hit.updated_at ?? hit.updatedAt ?? hit.last_seen ?? hit.lastmodified);
  const createdIso = toIso(hit.created_at ?? hit.createdAt ?? hit.first_seen ?? hit.date ?? hit.publishedAt);
  if (updatedIso || createdIso) {
    return {
      iso: (updatedIso ?? createdIso) as string,
      isUpdate: Boolean(updatedIso),
      createdIso,
      updatedIso,
    };
  }

  // Deterministic fallback: stable pseudo-age between ~1h and ~30 days.
  const id = hit.objectID ?? "";
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const ageMs = ((h % (30 * 24 * 60)) + 60) * 60 * 1000; // minutes (≥1h) → ms
  const iso = new Date(Date.now() - ageMs).toISOString();
  return { iso, isUpdate: true, createdIso: null, updatedIso: iso };
}

// Full French date + time for the tooltip, e.g. "28/05/2026 à 14:32".
function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${date} à ${time}`;
}

// Display order + suffix for each price unit, mirroring the sidebar toggle.
const PRICE_UNIT_SUFFIX: Record<PriceUnit, string> = {
  m2an: "/ m²/an",
  poste: "/ poste",
  mois: "/ mois",
};
const PRICE_UNIT_ORDER: PriceUnit[] = ["m2an", "poste", "mois"];

// Express a monthly rent (euros) in a given unit, computed from this listing's
// own surface / desk count. Unlike the sidebar — which converts a filter bound
// using reference constants because it knows no specific listing — each card
// holds the real values. Returns null when the field needed for the unit is
// missing (no surface for €/m²/an, no desks for €/poste).
function rentValueForUnit(
  monthlyEuro: number,
  unit: PriceUnit,
  surfaceM2: number,
  nbDesks: number,
): number | null {
  if (unit === "mois") return monthlyEuro;
  if (unit === "m2an") return surfaceM2 > 0 ? (monthlyEuro * 12) / surfaceM2 : null;
  if (unit === "poste") return nbDesks > 0 ? monthlyEuro / nbDesks : null;
  return null;
}

// The unit shown on the card face: the selected unit when computable, otherwise
// a monthly total so the card stays self-consistent rather than blank.
function rentInUnit(
  monthlyEuro: number,
  unit: PriceUnit,
  surfaceM2: number,
  nbDesks: number,
): { value: number; suffix: string } {
  const value = rentValueForUnit(monthlyEuro, unit, surfaceM2, nbDesks);
  if (value == null) return { value: monthlyEuro, suffix: PRICE_UNIT_SUFFIX.mois };
  return { value, suffix: PRICE_UNIT_SUFFIX[unit] };
}

interface Props {
  hit: AlgoliaUnitHit;
  onOpen?: (objectID: string) => void;
  // Selected price unit from the filters; drives how a rental price is shown.
  priceUnit?: PriceUnit;
  // When true, reveal the brief-matching score ring in the card's top-right
  // corner. Hidden by default until the visitor evaluates scoring.
  showMatch?: boolean;
}

export function AlgoliaHitCard({ hit, onOpen, priceUnit = "mois", showMatch = false }: Props) {
  const [current, setCurrent] = useState(0);
  const mediaRef = useRef<HTMLDivElement>(null);

  // Demo-only matching score against the project brief. Seeded once per card so
  // it stays stable across re-renders and toggles of the scoring panel.
  const [matchScore] = useState(() => 38 + Math.floor(Math.random() * 60));

  const images = (hit.picture_urls?.length
    ? hit.picture_urls
    : hit.main_picture_url
    ? [hit.main_picture_url]
    : []
  ).slice(0, 3);
  if (!images.length) images.push("https://placehold.co/400x300/F1F5F9/94A3B8?text=Pas+de+photo");

  const arr = arrFromPostal(hit.location?.postal_code ?? "");
  const metroLines = METRO_BY_ARR[arr] ?? [];
  const categoryLabel = CATEGORY_LABELS[hit.category] ?? hit.category ?? "Bien";
  const txType = hit.transaction_types?.[0];
  const txLabel = TRANSACTION_LABELS[txType] ?? txType ?? "";
  // Offices are overwhelmingly let, so a bureau on sale is the exception worth
  // flagging straight on the card rather than only in the category tooltip.
  const isOffice = hit.category === "office";
  const isOfficeSale = isOffice && txType === "sale";
  const isAvailable = (hit.statuses ?? []).includes("available");

  let priceFrom = "";
  let priceLabel = "Prix sur demande";
  let priceUnitLabel = "";
  // Per-unit breakdown for the hover tooltip (rentals only). null value = the
  // field needed for that unit is missing for this listing.
  let rentBreakdown: { unit: PriceUnit; suffix: string; value: number | null }[] | null = null;
  if (txType === "rental" && hit.rent_monthly_cents > 0) {
    const monthlyEuro = hit.rent_monthly_cents / 100;
    const { value, suffix } = rentInUnit(monthlyEuro, priceUnit, hit.surface_m2, hit.nb_desks);
    priceFrom = "à partir ";
    priceLabel = `${Math.round(value).toLocaleString("fr-FR")} €`;
    priceUnitLabel = suffix;
    rentBreakdown = PRICE_UNIT_ORDER.map((unit) => ({
      unit,
      suffix: PRICE_UNIT_SUFFIX[unit],
      value: rentValueForUnit(monthlyEuro, unit, hit.surface_m2, hit.nb_desks),
    }));
  } else if (txType === "sale" && hit.price_cents > 0) {
    priceLabel = `${Math.round(hit.price_cents / 100).toLocaleString("fr-FR")} €`;
  }

  // Prefer the exact distance to the matched geo location; `geoDistance` is
  // bucketed by `aroundPrecision` (500 m) so it collapses to 0 for near hits.
  const rankingInfo = (hit as { _rankingInfo?: RankingInfo })._rankingInfo;
  const distance = formatDistance(
    rankingInfo?.matchedGeoLocation?.distance ?? rankingInfo?.geoDistance,
  );

  const age = hitDates(hit as unknown as AlgoliaUnit & Record<string, unknown>);

  const title = hit.location?.city
    ? `${hit.name || categoryLabel}, ${hit.location.city}`
    : hit.name || categoryLabel;

  const goNext = () => {
    // Keep the active photo in view when navigating on small screens.
    mediaRef.current!.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setCurrent((c) => (c + 1) % images.length);
  };
  const goPrev = () => {
    mediaRef.current!.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setCurrent((c) => (c - 1) % images.length);
  };

  return (
    <TooltipProvider delayDuration={150}>
      <article
        className="prop-card"
        onClick={() => onOpen?.(hit.objectID)}
        role={onOpen ? "button" : "article"}
        tabIndex={onOpen ? 0 : undefined}
        onKeyDown={(e) => {
          if (onOpen && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onOpen(hit.objectID);
          }
        }}
      >
        {showMatch && (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="prop-card-matchwrap" onClick={(e) => e.stopPropagation()}>
                <div
                  className={`prop-card-match${matchScore < 50 ? " is-low" : matchScore < 70 ? " is-mid" : ""}`}
                  role="img"
                  aria-label={`Correspondance ${matchScore} pourcent avec le brief`}
                  style={{ ["--match" as string]: `${matchScore}` }}
                >
                  <span>{matchScore}%</span>
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-[200px] text-xs">
              Correspondance avec votre brief projet
            </TooltipContent>
          </Tooltip>
        )}
        <div className="prop-card-top">
          <div className="prop-card-media">
            <img src={images[current]} alt={title} loading="lazy" />
            <button
              className="prop-card-fav"
              aria-label="Favori"
              onClick={(e) => e.stopPropagation()}
            >
              {Icons.heart(12)}
            </button>
            {images.length > 1 && (
              <>
                <button
                  className="prop-card-nav prop-card-nav-prev"
                  aria-label="Image précédente"
                  onClick={(e) => { e.stopPropagation(); goPrev(); }}
                >
                  {Icons.chevLeft(12)}
                </button>
                <button
                  className="prop-card-nav prop-card-nav-next"
                  aria-label="Image suivante"
                  onClick={(e) => { e.stopPropagation(); goNext(); }}
                >
                  {Icons.chevRight(12)}
                </button>
                <div className="prop-card-dots" aria-hidden>
                  {images.map((_, i) => (
                    <span
                      key={i}
                      className={`prop-card-dots-dot${i === current ? " is-active" : ""}`}
                    />
                  ))}
                </div>
              </>
            )}
            <span className="prop-card-badge">
              <span
                className="prop-card-badge-dot"
                aria-hidden
                style={isAvailable ? undefined : { background: "#F59E0B" }}
              />
              {isAvailable ? "Dispo" : "Sous offre"}
            </span>
          </div>

          <div className="prop-card-info">
            <h3 className="prop-card-title">{title}</h3>
            <div className="prop-card-tagrow">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="prop-card-tagpill">{categoryLabel}</span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[220px] text-xs">
                  {txLabel ? `${txLabel} · ${categoryLabel}` : categoryLabel}
                </TooltipContent>
              </Tooltip>
              {isOfficeSale && <span className="prop-card-salepill">À vendre</span>}
              {hit.is_new && <span className="prop-card-newpill">Neuf</span>}
              {distance && (
                <span className="prop-card-distpill" title="Distance au point recherché">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
                    <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                  {distance}
                </span>
              )}
              {metroLines.map((line) => {
                const c = METRO_COLORS[line] ?? { bg: "#94A3B8", fg: "#fff" };
                return (
                  <span
                    key={line}
                    className="prop-card-dot"
                    style={{ background: c.bg, color: c.fg }}
                    aria-label={`Ligne ${line}`}
                  >
                    {line}
                  </span>
                );
              })}
            </div>

            <div className="prop-card-meta">
              <div className="prop-card-cap">
                {hit.surface_m2 > 0 ? (
                  hit.is_surface_estimated ? (
                    <span className="prop-card-cap-est">
                      Sup. {hit.surface_m2} m²<EstimatedSparkle />
                    </span>
                  ) : (
                    `Sup. ${hit.surface_m2} m²`
                  )
                ) : (
                  "Surface NC"
                )}
                {isOffice && hit.nb_desks > 0 && (
                  <>
                    <span className="prop-card-cap-sep">|</span>
                    {hit.is_nb_desk_estimated ? (
                      <span className="prop-card-cap-est">
                        {hit.nb_desks} postes<EstimatedSparkle />
                      </span>
                    ) : (
                      <>{hit.nb_desks} postes</>
                    )}
                  </>
                )}
              </div>
              {isOffice && (rentBreakdown ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="prop-card-price">
                      {priceFrom && <span className="prop-card-price-from">{priceFrom}</span>}
                      <span className="prop-card-price-val">{priceLabel}</span>
                      {priceUnitLabel && <span className="prop-card-price-unit"> {priceUnitLabel}</span>}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" align="end" className="prop-card-price-tip">
                    <ul className="prop-card-price-tip-list">
                      {rentBreakdown.map((row) => (
                        <li
                          key={row.unit}
                          className={`prop-card-price-tip-row${row.unit === priceUnit ? " is-active" : ""}`}
                        >
                          <span className="prop-card-price-tip-val">
                            {row.value == null
                              ? "n.c."
                              : `${Math.round(row.value).toLocaleString("fr-FR")} €`}
                          </span>
                          <span className="prop-card-price-tip-unit">{row.suffix}</span>
                        </li>
                      ))}
                    </ul>
                  </TooltipContent>
                </Tooltip>
              ) : (
                <div className="prop-card-price">
                  {priceFrom && <span className="prop-card-price-from">{priceFrom}</span>}
                  <span className="prop-card-price-val">{priceLabel}</span>
                  {priceUnitLabel && <span className="prop-card-price-unit"> {priceUnitLabel}</span>}
                </div>
              ))}
            </div>

            <Tooltip>
              <TooltipTrigger asChild>
                <span className="prop-card-agerow">
                  {Icons.clock(12)}
                  {age.isUpdate ? "MàJ " : "Publié "}
                  {timeAgo(age.iso)}
                </span>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                {age.updatedIso && <div>Mis à jour le {formatDateTime(age.updatedIso)}</div>}
                {age.createdIso && <div>Ajouté le {formatDateTime(age.createdIso)}</div>}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </article>
    </TooltipProvider>
  );
}
