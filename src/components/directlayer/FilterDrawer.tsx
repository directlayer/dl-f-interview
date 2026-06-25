import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useRefinementList, useMenu, useRange, useToggleRefinement, useCurrentRefinements, useClearRefinements, useInstantSearch, useSortBy } from "react-instantsearch";
import { MapPin, X } from "lucide-react";
import { Icons } from "./icons";
import { CATEGORY_LABELS, CATEGORY_ORDER, CATEGORY_GROUPS, TRANSACTION_LABELS, categoryIcon } from "./AlgoliaHitCard";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import AddressRadiusMap from "./AddressRadiusMap";
import AreaBoundsMap from "./AreaBoundsMap";
import { type AreaRing } from "@/lib/area-polygon";
import { PlacesAutocomplete, type SelectedPlace } from "@/components/places-autocomplete";

// Radius step shape shared with the page (Auto + fixed km buckets).
export interface RadiusStep {
  km: number | null;
  label: string;
}

// The exact geo params the page hands to Algolia's <Configure> — mirrored here so
// the drawer's location debug panel can print precisely what was applied.
export type GeoDebugParams =
  | { aroundLatLng: string; aroundPrecision: number; aroundRadius?: number }
  | { insidePolygon: number[][] };

// Everything the drawer's "Adresse" mode needs to drive the page-level geo state.
export interface LocationControls {
  location: SelectedPlace | null;
  query: string;
  radiusIdx: number;
  radiusSteps: readonly RadiusStep[];
  onQueryChange: (value: string) => void;
  onSelect: (place: SelectedPlace) => void;
  onRadiusIdxChange: (idx: number) => void;
  onClear: () => void;
  // Preview geometry for area selections: the real OSM boundary ring (when
  // resolved) and a kind-based radius fallback for the circle when it isn't.
  areaPolygon: AreaRing | null;
  areaRadiusM: number | null;
  // Computed Algolia geo params, for the debug panel only (optional — screens
  // without geo debug omit it).
  geo?: GeoDebugParams | null;
}

// The `amenities` facet mixes English slugs (AIR_CONDITIONING, wifi), snake_case
// (rj45_wiring) and ready-made French phrases ("Café & thé inclus"). Map the
// known slugs to French; anything else is prettified by `amenityLabel` below.
const AMENITY_LABELS: Record<string, string> = {
  wifi: "Wi-Fi",
  AIR_CONDITIONING: "Climatisation",
  PRINTER: "Imprimante",
  fresh_water: "Point d'eau",
  kitchen: "Cuisine",
  FRIDGE: "Réfrigérateur",
  badge_access: "Accès par badge",
  NATURAL_LIGHT: "Lumière naturelle",
  wheelchair_access: "Accès PMR",
  GARDEN: "Jardin",
  TERRACE: "Terrasse",
  alarm: "Alarme",
  SCREEN: "Écran",
  rj45_wiring: "Câblage RJ45",
  PAPERBOARD: "Paperboard",
  PHONE_BOX: "Cabine téléphonique",
  MICROWAVE: "Micro-ondes",
  HDMI_CABLE: "Câble HDMI",
  VIDEO_PROJECTOR: "Vidéoprojecteur",
  CELLAR: "Cave",
  networking: "Espace networking",
  "24_7_access": "Accès 24/7",
  community_manager: "Community manager",
  ARTIFICIAL_LIGHT: "Lumière artificielle",
  BALCONY: "Balcon",
  cafeteria: "Cafétéria",
  bike_parking: "Parking vélos",
  INDIVIDUAL_STORAGE: "Rangement individuel",
  mail_service: "Service courrier",
  VIDEOCONFERENCE: "Visioconférence",
  shower: "Douche",
  VIDEO_SURVEILLANCE: "Vidéosurveillance",
  pets_allowed: "Animaux acceptés",
  WHITEBOARD_WALL: "Mur inscriptible",
  ERP_COMPLIANT: "Conforme ERP",
  POOL: "Piscine",
  SOUND_EQUIPMENT: "Équipement audio",
  EV_CHARGING: "Borne de recharge",
  NOTEPAD_PEN: "Bloc-notes & stylo",
  MULTI_SOURCE_ADAPTER: "Adaptateur multi-sources",
};

// Turn a raw amenity value into a readable French label: known slugs from the
// map, existing French phrases untouched, anything else de-slugged (rj45_wiring
// → "Rj45 wiring") so no raw SCREAMING_CASE leaks into the UI.
export function amenityLabel(value: string): string {
  const known = AMENITY_LABELS[value];
  if (known) return known;
  if (/\s/.test(value) || /[À-ÿ]/.test(value)) return value;
  const words = value.replace(/[_-]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const SEARCH_FACETS = [
  {
    attribute: "category",
    label: "Type de bien",
    transformLabel: (v: string) => CATEGORY_LABELS[v] ?? v,
    getIcon: (v: string) => categoryIcon(v, 22),
    single: true,
    grouped: true,
  },
  { attribute: "location.city", label: "Localisation", searchable: true },
  {
    attribute: "transaction_types",
    label: "Transaction",
    transformLabel: (v: string) => TRANSACTION_LABELS[v] ?? v,
    single: true,
  },
  { attribute: "amenities", label: "Équipements", searchable: true, transformLabel: amenityLabel },
  { attribute: "sources", label: "Source", searchable: true },
] as const;

// Numeric min/max range filters, rendered alongside the bucket facets.
export const RANGE_FACETS = [
  { attribute: "surface_m2", label: "Surface (m²)", unit: "m²" },
  { attribute: "nb_desks", label: "Postes", unit: "postes" },
] as const;

// Canonical filter sequence shared by the drawer sections and the active chips,
// so a refinement's control and its chip always appear in the same order
// (Type de bien → Localisation → Transaction → Budget → Superficie → Nb postes,
// then the remaining facets). Attributes not listed fall to the end, keeping
// their relative order.
export const FILTER_ORDER: readonly string[] = [
  "category",
  "location.city",
  "transaction_types",
  "rent_monthly_cents",
  "surface_m2",
  "nb_desks",
  "amenities",
  "sources",
  "is_new",
];

export const filterOrderIndex = (attribute: string): number => {
  const i = FILTER_ORDER.indexOf(attribute);
  return i === -1 ? FILTER_ORDER.length : i;
};

// SeLoger-style price block: unit toggle + Budget min/max, applied to rent.
export const PRICE_FACET = { attribute: "rent_monthly_cents", label: "Budget" } as const;

export const PRICE_UNITS = [
  { id: "m2an", label: "€/m²/an", suffix: "€/m²/an" },
  { id: "poste", label: "€/poste", suffix: "€/poste" },
  { id: "mois", label: "€/mois", suffix: "€/mois" },
] as const;
export type PriceUnit = (typeof PRICE_UNITS)[number]["id"];

// The demo index only stores a monthly total rent (rent_monthly_cents); it has no
// €/m²/an or €/poste field. For those units we approximate via a reference surface
// (€/m²/an) or a reference desk count (€/poste) so the bound still maps onto a
// sensible monthly range. Desk density mirrors the rest of the app (≈ 8 m²/poste).
const REF_SQM = 100;
const REF_DESKS = Math.round(REF_SQM / 8);

export type FacetAttribute = (typeof SEARCH_FACETS)[number]["attribute"];
export type RangeFacetAttribute = (typeof RANGE_FACETS)[number]["attribute"];

// Short labels used to prefix numeric/range chips in the active-filter bar so a
// bound like "≥ 10" reads as "Postes ≥ 10" rather than an anonymous number.
// Optional prefix before a numeric range chip (e.g. "Surface ≥ 200 m²"). Some
// attributes read better with no prefix and a trailing noun instead (Postes).
const ATTRIBUTE_LABELS: Record<string, string> = {
  surface_m2: "Surface",
  rent_monthly_cents: "Loyer",
};

// Unit/noun suffix appended to a numeric range chip (e.g. "Surface ≥ 200 m²",
// "≥ 100 postes").
const ATTRIBUTE_UNITS: Record<string, string> = {
  surface_m2: "m²",
  nb_desks: "postes",
};

interface RefinementLike {
  attribute: string;
  label: string;
  operator?: string;
  value?: number | string;
}

const RENT_OP_SYMBOL: Record<string, string> = { ">=": "≥", ">": ">", "<=": "≤", "<": "<", "=": "=" };

// Reverse of the toCents conversion in PriceRangeFacetSection: turn a stored
// monthly-rent value (cents) back into the unit the user is viewing.
function centsToUnit(cents: number, unitId: PriceUnit): number {
  const monthlyEuro = cents / 100;
  if (unitId === "mois") return monthlyEuro;
  if (unitId === "poste") return monthlyEuro / REF_DESKS;
  return (monthlyEuro * 12) / REF_SQM;
}

// Active-filter chip for the Loyer range, expressed in the selected unit
// (e.g. "Loyer ≤ 500 €/mois") rather than the opaque stored cents ("≤ 50000").
function rentChipLabel(r: RefinementLike, unitId: PriceUnit): string {
  const unit = PRICE_UNITS.find((u) => u.id === unitId) ?? PRICE_UNITS[0];
  const symbol = r.operator ? RENT_OP_SYMBOL[r.operator] ?? "" : "";
  const amount = Math.round(centsToUnit(Number(r.value), unitId));
  return `Loyer ${symbol} ${amount.toLocaleString("fr-FR")} ${unit.suffix}`.replace(/ +/g, " ").trim();
}

// Renders the visible text of an active-filter chip.
export function refinementChipLabel(attribute: string, r: RefinementLike, priceUnit: PriceUnit = "mois"): string {
  if (attribute === PRICE_FACET.attribute && r.value != null) {
    return rentChipLabel(r, priceUnit);
  }
  if (attribute === "amenities") {
    return amenityLabel(r.label);
  }
  if (attribute === "is_new") {
    return "Neuf";
  }
  if (attribute === "transaction_types") {
    return TRANSACTION_LABELS[r.label] ?? r.label;
  }
  const prefix = ATTRIBUTE_LABELS[attribute];
  const unit = ATTRIBUTE_UNITS[attribute];
  const isRange = r.operator || /^[<>≥≤=]/.test(r.label.trim());
  if (isRange && (prefix || unit)) {
    return [prefix, r.label, unit].filter(Boolean).join(" ");
  }
  return CATEGORY_LABELS[r.label] ?? r.label;
}

// Counts are shown precisely when small or exhaustive, otherwise rounded down to
// their order of magnitude with a "+" (e.g. 247 → "200+", 1 300 → "1 000+").
export function formatCount(count: number, exhaustive: boolean): string {
  if (count < 100 || exhaustive) return count.toLocaleString("fr-FR");
  return magnitudeLabel(count);
}

// Facet counts are shown by order of magnitude (e.g. 14 290 → "10 000+",
// 247 → "200+"). Below 10 the count is exact and small enough to spell out the
// noun ("8 biens") so the figure reads as a concrete quantity, not a magnitude.
export function formatFacetCount(count: number): string {
  if (count < 10) return `${count.toLocaleString("fr-FR")} bien${count !== 1 ? "s" : ""}`;
  return magnitudeLabel(count);
}

// Number-only magnitude label for stat lines (e.g. 4 224 → "4 000+"), mirroring
// the facet-count rounding but without an appended noun.
export function formatCountMagnitude(count: number): string {
  if (count < 10) return count.toLocaleString("fr-FR");
  return magnitudeLabel(count);
}

function magnitudeLabel(count: number): string {
  const magnitude = Math.pow(10, Math.floor(Math.log10(count)));
  const bucket = Math.floor(count / magnitude) * magnitude;
  return `${bucket.toLocaleString("fr-FR")}+`;
}

type ExhaustiveResults = {
  exhaustiveNbHits?: boolean;
  exhaustiveFacetsCount?: boolean;
  exhaustive?: { nbHits?: boolean; facetsCount?: boolean };
} | null | undefined;

export function readExhaustive(results: ExhaustiveResults) {
  return {
    hits: results?.exhaustiveNbHits ?? results?.exhaustive?.nbHits ?? false,
    facets: results?.exhaustiveFacetsCount ?? results?.exhaustive?.facetsCount ?? false,
  };
}

// ── Single accordion section ─────────────────────────────────────────────────

interface FacetSectionProps {
  attribute: string;
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  transformLabel?: (v: string) => string;
  getIcon?: (v: string) => ReactNode;
  searchable?: boolean;
  grid?: boolean;
}

function FacetSection({ attribute, label, isOpen, onToggle, transformLabel, getIcon, searchable, grid }: FacetSectionProps) {
  // `searchable` is supported by the connector but absent from this version's
  // hook typings — spread it in so we keep type-safety on the rest of the params.
  const searchableParam: { searchable?: boolean } = searchable ? { searchable: true } : {};
  const { items, refine, searchForItems, isShowingMore, canToggleShowMore, toggleShowMore } =
    useRefinementList({ attribute, limit: 8, showMore: true, showMoreLimit: 16, ...searchableParam });
  const [query, setQuery] = useState("");
  const refinedCount = items.filter((i) => i.isRefined).length;

  const list = (
    <ul className={`filter-refinement-list${grid ? " filter-refinement-list--grid" : ""}`}>
      {items.map((item) => (
        <li key={item.label}>
          <label
            className={`filter-refinement-item${item.isRefined ? " filter-refinement-item--refined" : ""}`}
          >
            <span className="filter-refinement-checkbox" aria-hidden>
              {item.isRefined && Icons.check(10)}
            </span>
            {getIcon && (
              <span className="filter-refinement-icon" aria-hidden>{getIcon(item.value)}</span>
            )}
            <span className="filter-refinement-label">
              {transformLabel ? transformLabel(item.label) : item.label}
            </span>
            <span className="filter-refinement-count">
              {formatFacetCount(item.count)}
            </span>
            <input
              type="checkbox"
              checked={item.isRefined}
              onChange={() => refine(item.value)}
              className="sr-only"
            />
          </label>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={`filter-section${searchable ? " filter-section--searchable" : ""}`}>
      <button className="filter-section-head" onClick={onToggle}>
        <div className="filter-section-head-left">
          <span className="filter-section-title">{label}</span>
          {refinedCount > 0 && <span className="filter-section-badge">{refinedCount}</span>}
        </div>
        <span className="filter-section-toggle" aria-hidden>
          {isOpen ? Icons.chevUp(16) : Icons.chevDown(16)}
        </span>
      </button>
      <div className={`filter-section-body${isOpen ? " filter-section-body--open" : ""}`}>
        {searchable && (
          <div className="filter-facet-search">
            <span className="filter-facet-search-icon" aria-hidden>{Icons.search(13)}</span>
            <input
              className="filter-facet-search-input"
              type="search"
              value={query}
              placeholder={`Rechercher ${label.toLowerCase()}…`}
              onChange={(e) => { setQuery(e.target.value); searchForItems(e.target.value); }}
              aria-label={`Rechercher dans ${label}`}
            />
            {query && (
              <button
                className="filter-facet-search-clear"
                onClick={() => { setQuery(""); searchForItems(""); }}
                aria-label="Effacer la recherche"
              >
                {Icons.x(14)}
              </button>
            )}
          </div>
        )}
        {items.length === 0 ? (
          <p className="filter-no-items">Aucune option disponible</p>
        ) : searchable ? (
          <div className="filter-facet-list-scroll">{list}</div>
        ) : (
          list
        )}
        {canToggleShowMore && (
          <button className="filter-facet-showmore" onClick={toggleShowMore}>
            {isShowingMore ? "Voir moins" : "Voir plus"}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Single-select facet (radio, static order) ───────────────────────────────

const categoryOrderIndex = (slug: string) => {
  const i = CATEGORY_ORDER.indexOf(slug);
  return i === -1 ? CATEGORY_ORDER.length : i;
};

// Stable reference — passing an inline comparator would make react-instantsearch
// re-register the widget every render (functions never compare equal), looping.
const categorySortBy = (a: { name: string }, b: { name: string }) =>
  categoryOrderIndex(a.name) - categoryOrderIndex(b.name);

// Transaction is a fixed two-option facet — pin Vente before Location so the
// order never flips with the result counts (default sort is count:desc).
const TRANSACTION_ORDER = ["sale", "rental"];
const transactionOrderIndex = (slug: string) => {
  const i = TRANSACTION_ORDER.indexOf(slug);
  return i === -1 ? TRANSACTION_ORDER.length : i;
};
const transactionSortBy = (a: { name: string }, b: { name: string }) =>
  transactionOrderIndex(a.name) - transactionOrderIndex(b.name);

interface MenuItem {
  label: string;
  value: string;
  count: number;
  isRefined: boolean;
}

interface MenuFacetSectionProps {
  attribute: string;
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  transformLabel?: (v: string) => string;
  getIcon?: (v: string) => ReactNode;
  groups?: { label: string; slugs: string[] }[];
  sortBy?: (a: { name: string }, b: { name: string }) => number;
}

function MenuFacetSection({ attribute, label, isOpen, onToggle, transformLabel, getIcon, groups, sortBy = categorySortBy }: MenuFacetSectionProps) {
  // No showMore when grouped: all values are laid out across the buckets.
  const { items, refine } = useMenu({
    attribute,
    limit: groups ? 50 : 8,
    sortBy,
  });

  const renderItem = (item: MenuItem) => (
    <li key={item.label}>
      <label className={`filter-cat-tile${item.isRefined ? " filter-cat-tile--active" : ""}`}>
        {getIcon && (
          <span className="filter-cat-tile-icon" aria-hidden>{getIcon(item.label)}</span>
        )}
        <span className="filter-cat-tile-text">
          <span className="filter-cat-tile-label">
            {transformLabel ? transformLabel(item.label) : item.label}
          </span>
          <span className="filter-cat-tile-count">
            {formatFacetCount(item.count)}
          </span>
        </span>
        <input
          type="radio"
          name={`facet-${attribute}`}
          checked={item.isRefined}
          onChange={() => refine(item.value)}
          className="sr-only"
        />
      </label>
    </li>
  );

  // Bucket the menu items: each item keyed by its slug (item.label); any value
  // not assigned to a group is appended to the last bucket.
  const itemBySlug = new Map(items.map((it) => [it.label, it as MenuItem]));
  const grouped = groups?.map((group, gi) => {
    const slugs =
      gi === groups.length - 1
        ? [...group.slugs, ...items.map((it) => it.label).filter((s) => !groups.some((g) => g.slugs.includes(s)))]
        : group.slugs;
    return { label: group.label, items: slugs.map((s) => itemBySlug.get(s)).filter(Boolean) as MenuItem[] };
  });

  return (
    <div className={`filter-section${grouped ? " filter-section--menu" : ""}`}>
      <button className="filter-section-head" onClick={onToggle}>
        <div className="filter-section-head-left">
          <span className="filter-section-title">{label}</span>
        </div>
        <span className="filter-section-toggle" aria-hidden>
          {isOpen ? Icons.chevUp(16) : Icons.chevDown(16)}
        </span>
      </button>
      <div className={`filter-section-body${isOpen ? " filter-section-body--open" : ""}`}>
        {items.length === 0 ? (
          <p className="filter-no-items">Aucune option disponible</p>
        ) : grouped ? (
          grouped.map((group) =>
            group.items.length === 0 ? null : (
              <div className="filter-group" key={group.label}>
                <p className="filter-group-label">{group.label}</p>
                <ul className="filter-cat-grid">
                  {group.items.map(renderItem)}
                </ul>
              </div>
            )
          )
        ) : (
          <ul className="filter-cat-grid">
            {items.map((item) => renderItem(item as MenuItem))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ── Numeric min/max range section ────────────────────────────────────────────

interface RangeFacetSectionProps {
  attribute: string;
  label: string;
  unit: string;
  isOpen: boolean;
  onToggle: () => void;
}

function RangeFacetSection({ attribute, label, unit, isOpen, onToggle }: RangeFacetSectionProps) {
  const { start, refine } = useRange({ attribute });
  const lo = Number.isFinite(start[0]) ? String(start[0]) : "";
  const hi = Number.isFinite(start[1]) ? String(start[1]) : "";
  const [minVal, setMinVal] = useState(lo);
  const [maxVal, setMaxVal] = useState(hi);
  // Keep local inputs in sync when refinements change elsewhere (e.g. "Tout effacer").
  useEffect(() => { setMinVal(lo); }, [lo]);
  useEffect(() => { setMaxVal(hi); }, [hi]);
  const active = lo !== "" || hi !== "";

  const apply = (nextMin: string, nextMax: string) => {
    refine([
      nextMin === "" ? undefined : Number(nextMin),
      nextMax === "" ? undefined : Number(nextMax),
    ]);
  };

  return (
    <div className="filter-section">
      <button className="filter-section-head" onClick={onToggle}>
        <div className="filter-section-head-left">
          <span className="filter-section-title">{label}</span>
          {active && <span className="filter-section-badge">1</span>}
        </div>
        <span className="filter-section-toggle" aria-hidden>
          {isOpen ? Icons.chevUp(16) : Icons.chevDown(16)}
        </span>
      </button>
      <div className={`filter-section-body${isOpen ? " filter-section-body--open" : ""}`}>
        <div className="filter-range">
          <div className="filter-range-field">
            <label className="filter-range-label">Minimum</label>
            <div className="filter-range-input-wrap">
              <input
                className="filter-range-input"
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Min."
                value={minVal}
                aria-label={`${label} minimum`}
                onChange={(e) => { setMinVal(e.target.value); apply(e.target.value, maxVal); }}
              />
              <span className="filter-range-unit">{unit}</span>
            </div>
          </div>
          <div className="filter-range-field">
            <label className="filter-range-label">Maximum</label>
            <div className="filter-range-input-wrap">
              <input
                className="filter-range-input"
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Max."
                value={maxVal}
                aria-label={`${label} maximum`}
                onChange={(e) => { setMaxVal(e.target.value); apply(minVal, e.target.value); }}
              />
              <span className="filter-range-unit">{unit}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Price range section (SeLoger-style: unit toggle + Loyer min/max) ─────────

interface PriceRangeFacetSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  unit: PriceUnit;
  onUnitChange: (next: PriceUnit) => void;
}

function PriceRangeFacetSection({ isOpen, onToggle, unit, onUnitChange }: PriceRangeFacetSectionProps) {
  const { start, refine } = useRange({ attribute: PRICE_FACET.attribute });
  const [minVal, setMinVal] = useState("");
  const [maxVal, setMaxVal] = useState("");
  const active = Number.isFinite(start[0]) || Number.isFinite(start[1]);
  const suffix = PRICE_UNITS.find((u) => u.id === unit)!.suffix;

  // Convert a user-entered bound (in the active unit) into monthly rent cents.
  const toCents = (raw: string, nextUnit: PriceUnit): number | undefined => {
    if (raw === "") return undefined;
    const n = Number(raw);
    if (!Number.isFinite(n)) return undefined;
    const monthlyEuro =
      nextUnit === "mois" ? n : nextUnit === "poste" ? n * REF_DESKS : (n * REF_SQM) / 12;
    return Math.round(monthlyEuro * 100);
  };

  const apply = (nextMin: string, nextMax: string, nextUnit: PriceUnit) => {
    refine([toCents(nextMin, nextUnit), toCents(nextMax, nextUnit)]);
  };

  // Bounds are unit-specific (300 €/m²/an ≠ 300 €/poste ≠ 300 €/mois), so a value
  // typed in one unit is meaningless in another — clear it when the unit changes.
  const changeUnit = (nextUnit: PriceUnit) => {
    onUnitChange(nextUnit);
    setMinVal("");
    setMaxVal("");
    refine([undefined, undefined]);
  };

  return (
    <div className="filter-section">
      <button className="filter-section-head" onClick={onToggle}>
        <div className="filter-section-head-left">
          <span className="filter-section-title">{PRICE_FACET.label}</span>
          {active && <span className="filter-section-badge">1</span>}
        </div>
        <span className="filter-section-toggle" aria-hidden>
          {isOpen ? Icons.chevUp(16) : Icons.chevDown(16)}
        </span>
      </button>
      <div className={`filter-section-body${isOpen ? " filter-section-body--open" : ""}`}>
        <div className="filter-price">
          <div className="filter-range-field">
            <span className="filter-range-label">Unités de prix</span>
            <ToggleGroup
              type="single"
              value={unit}
              onValueChange={(v) => v && changeUnit(v as PriceUnit)}
              className="filter-unit-toggle"
              aria-label="Unité de prix"
            >
              {PRICE_UNITS.map((u) => (
                <ToggleGroupItem key={u.id} value={u.id} className="filter-unit-tab">
                  {u.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div className="filter-range">
            <div className="filter-range-field">
              <label className="filter-range-label">Loyer minimum</label>
              <div className="filter-range-input-wrap">
                <input
                  className="filter-range-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="Min."
                  value={minVal}
                  aria-label={`Loyer minimum en ${suffix}`}
                  onChange={(e) => { setMinVal(e.target.value); apply(e.target.value, maxVal, unit); }}
                />
                <span className="filter-range-unit">{suffix}</span>
              </div>
            </div>
            <div className="filter-range-field">
              <label className="filter-range-label">Loyer maximum</label>
              <div className="filter-range-input-wrap">
                <input
                  className="filter-range-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="Max."
                  value={maxVal}
                  aria-label={`Loyer maximum en ${suffix}`}
                  onChange={(e) => { setMaxVal(e.target.value); apply(minVal, e.target.value, unit); }}
                />
                <span className="filter-range-unit">{suffix}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Active refinements (shared by the page bar and the drawer) ───────────────

// The Google Places selection and its radius drive geo params on <Configure>,
// outside Algolia's facet state — so they never show up in useCurrentRefinements.
// Pass them here to surface them alongside the real facet chips.
export interface GeoRefinementControls {
  location: SelectedPlace | null;
  radiusIdx: number;
  radiusSteps: readonly RadiusStep[];
  onClearLocation: () => void;
  onRadiusIdxChange: (idx: number) => void;
}

export interface ActiveChip {
  key: string;
  label: string;
  isLocation?: boolean;
  onRemove: () => void;
}

// Single source of truth for "what is currently refining the search": Algolia
// facet refinements + the geo location + its radius. Both the page bar and the
// drawer render exactly this list, so the two stay in lock-step.
export function useActiveRefinements(
  priceUnit: PriceUnit,
  geo?: GeoRefinementControls,
): { chips: ActiveChip[]; clearAll: () => void; canClear: boolean } {
  const { items } = useCurrentRefinements();
  const { refine: clearRefinements, canRefine } = useClearRefinements({ excludedAttributes: ["category"] });

  // Category surfaces its own state via the pill/radio, so it never becomes a chip.
  // is_new (the "Neuf" switch) does show as a removable chip alongside the others.
  const facetChips: ActiveChip[] = items
    .filter((item) => item.attribute !== "category")
    .slice()
    .sort((a, b) => filterOrderIndex(a.attribute) - filterOrderIndex(b.attribute))
    .flatMap((item) =>
      item.refinements.map((r) => ({
        key: `${item.attribute}-${r.label}`,
        label: refinementChipLabel(item.attribute, r, priceUnit),
        onRemove: () => item.refine(r),
      })),
    );

  const geoChips: ActiveChip[] = [];
  if (geo?.location) {
    geoChips.push({
      key: "geo-location",
      label: geo.location.address,
      isLocation: true,
      onRemove: geo.onClearLocation,
    });
    // Radius is only a distinct filter for a precise address on a hard (non-Auto)
    // radius; areas use a fixed kind-based radius rather than the slider.
    const step = geo.radiusSteps[geo.radiusIdx];
    if (geo.location.kind === "Adresse" && step?.km != null) {
      const autoIdx = Math.max(0, geo.radiusSteps.findIndex((s) => s.km == null));
      geoChips.push({
        key: "geo-radius",
        label: `Rayon : ${step.label}`,
        onRemove: () => geo.onRadiusIdxChange(autoIdx),
      });
    }
  }

  const clearAll = () => {
    clearRefinements();
    geo?.onClearLocation();
  };

  return {
    chips: [...geoChips, ...facetChips],
    clearAll,
    canClear: canRefine || Boolean(geo?.location),
  };
}

const ACTIVE_VARIANTS = {
  bar: {
    outer: "search-active-filters",
    chip: "search-active-chip",
    chipLocation: "search-active-chip search-active-chip--location",
    x: "search-active-chip-x",
    clear: "search-clear-all",
    clearLabel: "Supprimer",
  },
  drawer: {
    outer: "filter-drawer-active-chips",
    chip: "filter-active-chip",
    chipLocation: "filter-active-chip filter-active-chip--location",
    x: "filter-active-chip-x",
    clear: "filter-active-chip-clear",
    clearLabel: "Supprimer",
  },
} as const;

export function ActiveRefinementList({
  variant,
  priceUnit,
  geo,
}: {
  variant: keyof typeof ACTIVE_VARIANTS;
  priceUnit: PriceUnit;
  geo?: GeoRefinementControls;
}) {
  const { chips, clearAll, canClear } = useActiveRefinements(priceUnit, geo);
  const v = ACTIVE_VARIANTS[variant];
  if (chips.length === 0) return null;

  const body = (
    <>
      {chips.map((c) => (
        <button
          key={c.key}
          className={c.isLocation ? v.chipLocation : v.chip}
          onClick={c.onRemove}
          title={`Retirer ${c.label}`}
        >
          {c.isLocation ? <MapPin size={13} aria-hidden /> : null}
          {c.label}
          <span className={v.x} aria-hidden>×</span>
        </button>
      ))}
      {canClear ? (
        <button className={v.clear} onClick={clearAll}>
          {v.clearLabel}
        </button>
      ) : null}
    </>
  );

  return variant === "drawer" ? (
    <div className="filter-drawer-active">
      <div className={v.outer}>{body}</div>
    </div>
  ) : (
    <div className={v.outer}>{body}</div>
  );
}

// ── Boolean facet (is_new) — switch row inside the drawer ────────────────────

function NewFacetToggle() {
  const { value, refine } = useToggleRefinement({ attribute: "is_new", on: true });
  // Only surface the toggle when there are matching "neuf" results to filter to.
  if (!value.count) return null;
  return (
    <div className="filter-section filter-toggle-row">
      <div className="filter-toggle-text">
        <span className="filter-section-title">Neuf</span>
        <span className="filter-toggle-sub">Uniquement les biens neufs</span>
      </div>
      <Switch
        checked={value.isRefined}
        onCheckedChange={() => refine(value)}
        className="search-toggle-switch"
        aria-label="Afficher uniquement les biens neufs"
      />
    </div>
  );
}

// ── Localisation debug — Google metadata + exact Algolia geo params ──────────

// Round a coordinate for compact, stable display in the debug panel.
const fmtCoord = (n: number) => Number(n.toFixed(5));

// Swapped in place of the map preview when the visitor opens "Debug": the Google
// metadata behind the selection and the precise geo filter sent to Algolia. Kept
// in sync with the (now unused) inline panel in SearchPage.
function LocationDebug({
  place,
  geo,
  polygonPoints,
  isAuto,
}: {
  place: SelectedPlace;
  geo: GeoDebugParams | null;
  polygonPoints: number;
  isAuto: boolean;
}) {
  const { results } = useInstantSearch();
  const ms = results?.processingTimeMS;
  const isPolygon = Boolean(geo && "insidePolygon" in geo);
  const note =
    geo == null
      ? "Aucun filtre géographique appliqué."
      : isPolygon
        ? `Filtrage par polygone réel (OpenStreetMap) · ${polygonPoints} points.`
        : isAuto
          ? "Mode automatique : aroundRadius non transmis (rayon calculé par Algolia)."
          : "Filtrage par proximité (aroundRadius) autour du centre.";
  const display = isPolygon ? { insidePolygon: `[${polygonPoints} points]` } : geo;

  const rows: { label: string; value: string }[] = [
    { label: "Type détecté", value: place.kind },
    { label: "Adresse", value: place.address },
  ];
  if (place.lat != null && place.lng != null) {
    rows.push({ label: "Coordonnées", value: `${fmtCoord(place.lat)}, ${fmtCoord(place.lng)}` });
  }
  if (place.viewport) {
    const v = place.viewport;
    rows.push({
      label: "Bounding box",
      value: `N ${fmtCoord(v.north)} · S ${fmtCoord(v.south)} · E ${fmtCoord(v.east)} · O ${fmtCoord(v.west)}`,
    });
  }
  if (place.placeId) rows.push({ label: "Place ID", value: place.placeId });

  return (
    <div className="search-geo-debug filter-loc-debug">
      <div className="search-geo-meta">
        <p className="search-geo-meta-title">Métadonnées Google</p>
        <dl className="search-geo-meta-grid">
          {rows.map((r) => (
            <div key={r.label} className="search-geo-meta-row">
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
        {place.types?.length > 0 ? (
          <div className="search-geo-types">
            {place.types.map((t) => (
              <span key={t} className="search-geo-type-chip">{t}</span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="search-geo-meta">
        <p className="search-geo-meta-title">Filtre Algolia appliqué</p>
        <pre className="search-geo-code">{display ? JSON.stringify(display, null, 2) : "{}"}</pre>
        <p className="search-geo-meta-note">{note}</p>
        {typeof ms === "number" ? (
          <p className="search-geo-timing">
            Temps de réponse Algolia · <strong>{ms} ms</strong>
            {results?.nbHits != null ? ` · ${results.nbHits.toLocaleString("fr-FR")} résultats` : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}

// ── Localisation facet — Ville (city list) / Adresse (Google autocomplete) ───

interface LocationFacetSectionProps {
  label: string;
  isOpen: boolean;
  onToggle: () => void;
  controls: LocationControls;
}

function LocationFacetSection({ label, isOpen, onToggle, controls }: LocationFacetSectionProps) {
  const searchableParam: { searchable?: boolean } = { searchable: true };
  const { items, refine, searchForItems } = useRefinementList({
    attribute: "location.city",
    limit: 8,
    showMore: true,
    showMoreLimit: 16,
    ...searchableParam,
  });
  const [query, setQuery] = useState("");
  const hasAddress = Boolean(controls.location);
  const refinedCount = items.filter((i) => i.isRefined).length;
  // Adresse is the primary mode; only land on the city list if it's the one
  // already in use (city refinements set and no address selected).
  const [mode, setMode] = useState<"ville" | "adresse">(
    refinedCount > 0 && !hasAddress ? "ville" : "adresse",
  );

  const [debugOpen, setDebugOpen] = useState(false);

  const badge = refinedCount + (hasAddress ? 1 : 0);
  const place = controls.location;
  const step = controls.radiusSteps[controls.radiusIdx];
  const isAddress = place?.kind === "Adresse" && place.lat != null && place.lng != null;
  const hasPolygon = Boolean(controls.areaPolygon && place?.viewport);
  // An area (quartier/ville) we couldn't resolve a real polygon for: like a
  // precise address, it filters around a point, so the radius slider applies.
  const areaWithoutPolygon = Boolean(
    place && place.kind !== "Adresse" && !hasPolygon && place.lat != null && place.lng != null,
  );
  const showRadiusSlider = isAddress || areaWithoutPolygon;
  // Circle drawn in the preview: the slider radius when set, else the kind-based
  // default ("Auto"). Only addresses are ever truly auto (Algolia-computed).
  const previewRadiusM = step?.km != null ? step.km * 1000 : controls.areaRadiusM;
  const isAuto = Boolean(isAddress && step?.km == null);

  return (
    <div className="filter-section filter-section--searchable filter-section--loc">
      <button className="filter-section-head" onClick={onToggle}>
        <div className="filter-section-head-left">
          <span className="filter-section-title">{label}</span>
          {badge > 0 && <span className="filter-section-badge">{badge}</span>}
        </div>
        <span className="filter-section-toggle" aria-hidden>
          {isOpen ? Icons.chevUp(16) : Icons.chevDown(16)}
        </span>
      </button>

      <div className={`filter-section-body${isOpen ? " filter-section-body--open" : ""}`}>
        <ToggleGroup
          type="single"
          value={mode}
          onValueChange={(v) => v && setMode(v as "ville" | "adresse")}
          className="filter-loc-toggle"
        >
          <ToggleGroupItem value="adresse" className="filter-loc-toggle-item">Adresse</ToggleGroupItem>
          <ToggleGroupItem value="ville" className="filter-loc-toggle-item">Nom de ville</ToggleGroupItem>
        </ToggleGroup>

        {mode === "ville" ? (
          <>
            <div className="filter-facet-search">
              <span className="filter-facet-search-icon" aria-hidden>{Icons.search(13)}</span>
              <input
                className="filter-facet-search-input"
                type="search"
                value={query}
                placeholder="Rechercher une ville…"
                onChange={(e) => { setQuery(e.target.value); searchForItems(e.target.value); }}
                aria-label="Rechercher une ville"
              />
              {query && (
                <button
                  className="filter-facet-search-clear"
                  onClick={() => { setQuery(""); searchForItems(""); }}
                  aria-label="Effacer la recherche"
                >
                  {Icons.x(14)}
                </button>
              )}
            </div>
            {items.length === 0 ? (
              <p className="filter-no-items">Aucune ville disponible</p>
            ) : (
              <div className="filter-facet-list-scroll">
                <ul className="filter-refinement-list">
                  {items.map((item) => (
                    <li key={item.label}>
                      <label className={`filter-refinement-item${item.isRefined ? " filter-refinement-item--refined" : ""}`}>
                        <span className="filter-refinement-checkbox" aria-hidden>
                          {item.isRefined && Icons.check(10)}
                        </span>
                        <span className="filter-refinement-label">{item.label}</span>
                        <span className="filter-refinement-count">{formatFacetCount(item.count)}</span>
                        <input
                          type="checkbox"
                          checked={item.isRefined}
                          onChange={() => refine(item.value)}
                          className="sr-only"
                        />
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <div className="filter-loc-address">
            <PlacesAutocomplete
              className="filter-loc-address-field"
              countryCode="fr"
              value={controls.query}
              onValueChange={controls.onQueryChange}
              onPlaceSelect={controls.onSelect}
              placeholder="Adresse, quartier ou ville…"
            />

            {place ? (
              <>
                <div className="filter-loc-selected">
                  <MapPin size={15} className="filter-loc-selected-pin" aria-hidden />
                  <span className="filter-loc-selected-kind">{place.kind}</span>
                  <span className="filter-loc-selected-address">{place.address}</span>
                  <button
                    type="button"
                    className="filter-loc-selected-clear"
                    onClick={controls.onClear}
                    aria-label="Retirer la localisation"
                  >
                    <X size={14} />
                  </button>
                </div>

                {showRadiusSlider ? (
                  <div className="filter-loc-radius">
                    <div className="filter-loc-radius-head">
                      <span>Dans un rayon de</span>
                      <strong>{step?.km == null ? "Automatique" : step.label}</strong>
                    </div>
                    <Slider
                      className="filter-loc-slider"
                      min={0}
                      max={controls.radiusSteps.length - 1}
                      step={1}
                      value={[controls.radiusIdx]}
                      onValueChange={(v) => controls.onRadiusIdxChange(v[0])}
                      aria-label="Rayon de recherche"
                    />
                    <div className="filter-loc-radius-ticks">
                      {controls.radiusSteps.map((s, i) => (
                        <button
                          key={s.label}
                          type="button"
                          className={`filter-loc-tick${i === controls.radiusIdx ? " is-active" : ""}`}
                          onClick={() => controls.onRadiusIdxChange(i)}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* A preview of the selection — circle for an address/point area,
                    real boundary polygon for a resolved area — with a Debug toggle
                    that swaps the map for the exact Google + Algolia geo params. */}
                <div className="filter-loc-preview-wrap">
                  <div className="filter-loc-preview-head">
                    <span className="filter-loc-preview-lbl">
                      {hasPolygon ? "Aperçu de la zone" : "Aperçu du rayon"}
                    </span>
                    <button
                      type="button"
                      className={`search-geo-debug-toggle${debugOpen ? " is-open" : ""}`}
                      onClick={() => setDebugOpen((o) => !o)}
                      aria-expanded={debugOpen}
                    >
                      Debug {Icons.chevDown(14)}
                    </button>
                  </div>
                  {debugOpen ? (
                    <LocationDebug
                      place={place}
                      geo={controls.geo ?? null}
                      polygonPoints={controls.areaPolygon?.points.length ?? 0}
                      isAuto={isAuto}
                    />
                  ) : (
                    <div className="filter-loc-preview">
                      {isAddress ? (
                        <AddressRadiusMap
                          lat={place.lat as number}
                          lng={place.lng as number}
                          radiusM={step?.km == null ? null : step.km * 1000}
                        />
                      ) : hasPolygon ? (
                        <AreaBoundsMap
                          north={place.viewport!.north}
                          south={place.viewport!.south}
                          east={place.viewport!.east}
                          west={place.viewport!.west}
                          ring={controls.areaPolygon!.points}
                        />
                      ) : place.lat != null && place.lng != null ? (
                        <AddressRadiusMap
                          lat={place.lat}
                          lng={place.lng}
                          radiusM={previewRadiusM}
                        />
                      ) : null}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="filter-loc-hint">
                Saisissez une adresse pour filtrer par proximité.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Sort (replica index switch) ──────────────────────────────────────────────

// Each option maps to an Algolia index: the primary one for relevance, plus the
// replicas configured on the dashboard for price/recency sorting. The first
// entry (primary index) is the default. `useSortBy` swaps the active index and,
// because the option value lives in the index UI state, the choice is persisted
// in the URL via the page's `singleIndex` routing.
export const SORT_OPTIONS = [
  { value: "prod_units", label: "Pertinence" },
  { value: "prod_units_price_cents_asc", label: "Prix croissant" },
  { value: "prod_units_price_cents_desc", label: "Prix décroissant" },
  { value: "prod_units_updated_at_desc", label: "Plus récents" },
] as const;

function SortBySection() {
  const { currentRefinement, options, refine } = useSortBy({ items: SORT_OPTIONS as unknown as { value: string; label: string }[] });
  return (
    <div className="filter-section filter-section--sort">
      <div className="filter-sort">
        <span className="filter-section-title">Trier par</span>
        <div className="filter-sort-select-wrap">
          <select
            className="filter-sort-select"
            value={currentRefinement}
            onChange={(e) => refine(e.target.value)}
            aria-label="Trier les résultats"
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <span className="filter-sort-chevron" aria-hidden>{Icons.chevDown(16)}</span>
        </div>
      </div>
    </div>
  );
}

// ── Drawer ───────────────────────────────────────────────────────────────────

interface FilterDrawerProps {
  isOpen: boolean;
  openFacet: string | null;
  onClose: () => void;
  onFacetToggle: (attribute: string) => void;
  priceUnit: PriceUnit;
  onPriceUnitChange: (next: PriceUnit) => void;
  // When provided, the "Localisation" facet gains a Ville / Adresse toggle whose
  // Adresse mode drives the page geo state. Absent on screens without geo search.
  location?: LocationControls;
}

export function FilterDrawer({ isOpen, openFacet, onClose, onFacetToggle, priceUnit, onPriceUnitChange, location }: FilterDrawerProps) {
  const { results } = useInstantSearch();
  const { refine: clearAll, canRefine } = useClearRefinements();
  const nbHits = results?.nbHits ?? 0;

  return (
    <>
      <div
        className={`filter-drawer-overlay${isOpen ? " filter-drawer-overlay--visible" : ""}`}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={`filter-drawer${isOpen ? " filter-drawer--open" : ""}`}
        aria-label="Filtres"
        aria-hidden={!isOpen}
      >
        <div className="filter-drawer-head">
          <h2 className="filter-drawer-title">
            {Icons.sliders(16)}
            Filtres
          </h2>
          <button className="filter-drawer-close" onClick={onClose} aria-label="Fermer les filtres">
            {Icons.x(18)}
          </button>
        </div>

        <ActiveRefinementList
          variant="drawer"
          priceUnit={priceUnit}
          geo={
            location
              ? {
                  location: location.location,
                  radiusIdx: location.radiusIdx,
                  radiusSteps: location.radiusSteps,
                  onClearLocation: location.onClear,
                  onRadiusIdxChange: location.onRadiusIdxChange,
                }
              : undefined
          }
        />

        <div className="filter-drawer-body">
          <SortBySection />
          {(() => {
            // Collect every section with its attribute, then render in the shared
            // FILTER_ORDER so the drawer matches the active-chip sequence.
            const sections: { attribute: string; node: ReactNode }[] = [
              { attribute: "is_new", node: <NewFacetToggle /> },
              ...SEARCH_FACETS.map((facet) => ({
                attribute: facet.attribute,
                node:
                  "single" in facet && facet.single ? (
                    <MenuFacetSection
                      attribute={facet.attribute}
                      label={facet.label}
                      isOpen={openFacet === facet.attribute}
                      onToggle={() => onFacetToggle(facet.attribute)}
                      transformLabel={"transformLabel" in facet ? facet.transformLabel : undefined}
                      getIcon={"getIcon" in facet ? facet.getIcon : undefined}
                      groups={"grouped" in facet && facet.grouped ? CATEGORY_GROUPS : undefined}
                      sortBy={facet.attribute === "transaction_types" ? transactionSortBy : categorySortBy}
                    />
                  ) : facet.attribute === "location.city" && location ? (
                    <LocationFacetSection
                      label={facet.label}
                      isOpen={openFacet === facet.attribute}
                      onToggle={() => onFacetToggle(facet.attribute)}
                      controls={location}
                    />
                  ) : (
                    <FacetSection
                      attribute={facet.attribute}
                      label={facet.label}
                      isOpen={openFacet === facet.attribute}
                      onToggle={() => onFacetToggle(facet.attribute)}
                      transformLabel={"transformLabel" in facet ? facet.transformLabel : undefined}
                      getIcon={"getIcon" in facet ? facet.getIcon : undefined}
                      searchable={"searchable" in facet ? facet.searchable : undefined}
                    />
                  ),
              })),
              ...RANGE_FACETS.map((facet) => ({
                attribute: facet.attribute,
                node: (
                  <RangeFacetSection
                    attribute={facet.attribute}
                    label={facet.label}
                    unit={facet.unit}
                    isOpen={openFacet === facet.attribute}
                    onToggle={() => onFacetToggle(facet.attribute)}
                  />
                ),
              })),
              {
                attribute: PRICE_FACET.attribute,
                node: (
                  <PriceRangeFacetSection
                    isOpen={openFacet === PRICE_FACET.attribute}
                    onToggle={() => onFacetToggle(PRICE_FACET.attribute)}
                    unit={priceUnit}
                    onUnitChange={onPriceUnitChange}
                  />
                ),
              },
            ];
            return sections
              .slice()
              .sort((a, b) => filterOrderIndex(a.attribute) - filterOrderIndex(b.attribute))
              .map((s) => <Fragment key={s.attribute}>{s.node}</Fragment>);
          })()}
        </div>

        <div className="filter-drawer-footer">
          <button
            className="filter-drawer-clear"
            onClick={clearAll}
            disabled={!canRefine}
          >
            Effacer tout
          </button>
          <button className="filter-drawer-apply" onClick={onClose}>
            Voir {formatCountMagnitude(nbHits)} bien{nbHits !== 1 ? "s" : ""}
          </button>
        </div>
      </aside>
    </>
  );
}
