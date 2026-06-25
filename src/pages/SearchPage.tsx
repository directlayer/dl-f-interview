import { useEffect, useState, type ComponentProps } from "react";
import { liteClient } from "algoliasearch/lite";
import {
  InstantSearch,
  Configure,
  useHits,
  useSearchBox,
  useMenu,
  useRange,
  useCurrentRefinements,
  useClearRefinements,
  useInstantSearch,
  usePagination,
} from "react-instantsearch";
import { singleIndex } from "instantsearch.js/es/lib/stateMappings";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { Sidebar } from "@/components/directlayer/Sidebar";
import { TopBar } from "@/components/directlayer/TopBar";
import { AlgoliaHitCard, CATEGORY_LABELS, CATEGORY_ORDER, type AlgoliaUnit } from "@/components/directlayer/AlgoliaHitCard";
import {
  formatCount,
  readExhaustive,
  refinementChipLabel,
  filterOrderIndex,
  PRICE_FACET,
  PRICE_UNITS,
  type PriceUnit,
} from "@/components/directlayer/FilterDrawer";
import { Icons } from "@/components/directlayer/icons";

// Algolia search-only credentials come from the environment (.env.local — see
// .env.example). No fallback: the app fails fast if they're missing.
const ALGOLIA_APP_ID = import.meta.env.VITE_ALGOLIA_APP_ID;
const ALGOLIA_SEARCH_KEY = import.meta.env.VITE_ALGOLIA_SEARCH_KEY;
if (!ALGOLIA_APP_ID || !ALGOLIA_SEARCH_KEY) {
  throw new Error(
    "Missing Algolia credentials. Set VITE_ALGOLIA_APP_ID and VITE_ALGOLIA_SEARCH_KEY in .env.local (see .env.example).",
  );
}
const searchClient = liteClient(ALGOLIA_APP_ID, ALGOLIA_SEARCH_KEY);
const INDEX_NAME = "prod_units";

const searchRouting: ComponentProps<typeof InstantSearch>["routing"] = {
  stateMapping: singleIndex(INDEX_NAME),
};

// Approximate monthly rent → user-facing unit for the Budget pill labels.
const REF_SQM = 100;
const REF_DESKS = Math.round(REF_SQM / 8);

function centsToUnit(cents: number, unitId: PriceUnit): number {
  const monthlyEuro = cents / 100;
  if (unitId === "mois") return monthlyEuro;
  if (unitId === "poste") return monthlyEuro / REF_DESKS;
  return (monthlyEuro * 12) / REF_SQM;
}

function toCents(raw: string, unit: PriceUnit): number | undefined {
  if (raw === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  const monthlyEuro =
    unit === "mois" ? n : unit === "poste" ? n * REF_DESKS : (n * REF_SQM) / 12;
  return Math.round(monthlyEuro * 100);
}

function formatNumber(value: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return value;
  return n.toLocaleString("fr-FR");
}

const categoryOrderIndex = (slug: string) => {
  const i = CATEGORY_ORDER.indexOf(slug);
  return i === -1 ? CATEGORY_ORDER.length : i;
};

const categorySortBy = (a: { name: string }, b: { name: string }) =>
  categoryOrderIndex(a.name) - categoryOrderIndex(b.name);

const TXN_LABELS: Record<string, string> = { rental: "Location", sale: "Vente" };

// ── Generic filter pill + popover ────────────────────────────────────────────

interface FilterPillProps {
  label: string;
  value?: string | null;
  active: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  align?: "start" | "center" | "end";
  width?: string;
}

function FilterPill({
  label,
  value,
  active,
  open,
  onOpenChange,
  children,
  align = "start",
  width = "w-[340px]",
}: FilterPillProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`lf-pill${active ? " is-active" : ""}${open ? " is-open" : ""}`}
        >
          <span className="lf-pill-label">{label}</span>
          {value && <span className="lf-pill-value">{value}</span>}
          <span className="lf-pill-caret" aria-hidden>{Icons.chevDown(14)}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={8}
        className={`lf-pop ${width} p-0 rounded-[14px]`}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

// ── 1 · Type de bien ─────────────────────────────────────────────────────────

function CategoryPill({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { items, refine } = useMenu({
    attribute: "category",
    sortBy: categorySortBy,
    limit: 50,
  });
  const selected = items.find((i) => i.isRefined);
  const value = selected ? CATEGORY_LABELS[selected.value] ?? selected.label : null;

  return (
    <FilterPill label="Type de bien" value={value} active={!!selected} open={open} onOpenChange={onOpenChange}>
      <div className="lf-pop-body">
        <div className="lf-pop-list lf-pop-list-scroll">
          {items.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`lf-pop-row${item.isRefined ? " is-checked" : ""}`}
              onClick={() => refine(item.value)}
            >
              <span className="lf-pop-row-lbl">{CATEGORY_LABELS[item.value] ?? item.label}</span>
              {item.isRefined && (
                <span className="lf-pop-row-check" aria-hidden>{Icons.check(14)}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </FilterPill>
  );
}

// ── 2 · Transaction ──────────────────────────────────────────────────────────

function TransactionPill({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { items, refine } = useMenu({ attribute: "transaction_types", limit: 10 });
  const selected = items.find((i) => i.isRefined);
  const value = selected ? TXN_LABELS[selected.value] ?? selected.label : null;

  return (
    <FilterPill label="Transaction" value={value} active={!!selected} open={open} onOpenChange={onOpenChange}>
      <div className="lf-pop-body">
        <div className="lf-pop-list">
          {items.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`lf-pop-row${item.isRefined ? " is-checked" : ""}`}
              onClick={() => refine(item.value)}
            >
              <span className="lf-pop-row-lbl">{TXN_LABELS[item.value] ?? item.label}</span>
              {item.isRefined && (
                <span className="lf-pop-row-check" aria-hidden>{Icons.check(14)}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </FilterPill>
  );
}

// ── 3 · Superficie ───────────────────────────────────────────────────────────

function SurfacePill({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { start, refine } = useRange({ attribute: "surface_m2" });
  const lo = Number.isFinite(start[0]) ? String(start[0]) : "";
  const hi = Number.isFinite(start[1]) ? String(start[1]) : "";
  const [minVal, setMinVal] = useState(lo);
  const [maxVal, setMaxVal] = useState(hi);
  useEffect(() => { setMinVal(lo); }, [lo]);
  useEffect(() => { setMaxVal(hi); }, [hi]);
  const active = lo !== "" || hi !== "";
  const value = active
    ? `${lo ? formatNumber(lo) : "0"}–${hi ? formatNumber(hi) : "∞"} m²`
    : null;

  const apply = (min: string, max: string) => {
    refine([min === "" ? undefined : Number(min), max === "" ? undefined : Number(max)]);
  };

  return (
    <FilterPill label="Superficie" value={value} active={active} open={open} onOpenChange={onOpenChange}>
      <div className="lf-pop-body">
        <div className="lf-range">
          <label className="lf-field">
            <span className="lf-field-lbl">Surface minimum</span>
            <span className="lf-field-input">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="0"
                value={minVal}
                onChange={(e) => { setMinVal(e.target.value); apply(e.target.value, maxVal); }}
              />
              <span className="lf-field-suffix">m²</span>
            </span>
          </label>
          <label className="lf-field">
            <span className="lf-field-lbl">Surface maximum</span>
            <span className="lf-field-input">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="∞"
                value={maxVal}
                onChange={(e) => { setMaxVal(e.target.value); apply(minVal, e.target.value); }}
              />
              <span className="lf-field-suffix">m²</span>
            </span>
          </label>
        </div>
      </div>
    </FilterPill>
  );
}

// ── 4 · Budget ───────────────────────────────────────────────────────────────

function BudgetPill({
  open,
  onOpenChange,
  priceUnit,
  onPriceUnitChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  priceUnit: PriceUnit;
  onPriceUnitChange: (next: PriceUnit) => void;
}) {
  const { start, refine } = useRange({ attribute: PRICE_FACET.attribute });
  const suffix = PRICE_UNITS.find((u) => u.id === priceUnit)!.suffix;
  const loCents = Number.isFinite(start[0]) ? (start[0] as number) : null;
  const hiCents = Number.isFinite(start[1]) ? (start[1] as number) : null;
  const active = loCents != null || hiCents != null;
  const [minVal, setMinVal] = useState("");
  const [maxVal, setMaxVal] = useState("");

  useEffect(() => {
    setMinVal(loCents == null ? "" : String(Math.round(centsToUnit(loCents, priceUnit))));
  }, [loCents, priceUnit]);
  useEffect(() => {
    setMaxVal(hiCents == null ? "" : String(Math.round(centsToUnit(hiCents, priceUnit))));
  }, [hiCents, priceUnit]);

  const apply = (min: string, max: string, unit: PriceUnit) => {
    refine([toCents(min, unit), toCents(max, unit)]);
  };

  const changeUnit = (unit: PriceUnit) => {
    onPriceUnitChange(unit);
    setMinVal("");
    setMaxVal("");
    refine([undefined, undefined]);
  };

  const value = active
    ? `${loCents != null ? formatNumber(String(Math.round(centsToUnit(loCents, priceUnit)))) : "0"}–${hiCents != null ? formatNumber(String(Math.round(centsToUnit(hiCents, priceUnit)))) : "∞"} ${suffix}`
    : null;

  return (
    <FilterPill label="Budget" value={value} active={active} open={open} onOpenChange={onOpenChange} align="end">
      <div className="lf-pop-body">
        <div className="lf-pop-section-lbl">Budget</div>
        <div className="lf-tabs" role="tablist">
          {PRICE_UNITS.map((u) => (
            <button
              key={u.id}
              type="button"
              role="tab"
              aria-selected={priceUnit === u.id}
              className={`lf-tab${priceUnit === u.id ? " is-active" : ""}`}
              onClick={() => changeUnit(u.id)}
            >
              {u.label}
            </button>
          ))}
        </div>
        <div className="lf-range">
          <label className="lf-field">
            <span className="lf-field-lbl">Loyer minimum</span>
            <span className="lf-field-input">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="0"
                value={minVal}
                onChange={(e) => { setMinVal(e.target.value); apply(e.target.value, maxVal, priceUnit); }}
              />
              <span className="lf-field-suffix">{suffix}</span>
            </span>
          </label>
          <label className="lf-field">
            <span className="lf-field-lbl">Loyer maximum</span>
            <span className="lf-field-input">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="∞"
                value={maxVal}
                onChange={(e) => { setMaxVal(e.target.value); apply(minVal, e.target.value, priceUnit); }}
              />
              <span className="lf-field-suffix">{suffix}</span>
            </span>
          </label>
        </div>
      </div>
    </FilterPill>
  );
}

// ── Filter bar ───────────────────────────────────────────────────────────────

function SearchFilterBar({
  priceUnit,
  onPriceUnitChange,
}: {
  priceUnit: PriceUnit;
  onPriceUnitChange: (next: PriceUnit) => void;
}) {
  const [openPill, setOpenPill] = useState<string | null>(null);
  const toggle = (id: string) => (open: boolean) =>
    setOpenPill(open ? id : openPill === id ? null : openPill);

  return (
    <div className="lf-bar" role="toolbar" aria-label="Affiner la recherche">
      <div className="lf-bar-row">
        <div className="lf-pills">
          <CategoryPill open={openPill === "category"} onOpenChange={toggle("category")} />
          <TransactionPill open={openPill === "transaction"} onOpenChange={toggle("transaction")} />
          <SurfacePill open={openPill === "surface"} onOpenChange={toggle("surface")} />
          <BudgetPill
            open={openPill === "budget"}
            onOpenChange={toggle("budget")}
            priceUnit={priceUnit}
            onPriceUnitChange={onPriceUnitChange}
          />
        </div>
      </div>
    </div>
  );
}

// ── Keyword search ───────────────────────────────────────────────────────────

function SearchInput() {
  const { query, refine, clear } = useSearchBox();
  return (
    <div className="search-input-wrap">
      <span className="search-input-icon">{Icons.search(16)}</span>
      <input
        className="search-input"
        type="search"
        value={query}
        onChange={(e) => refine(e.target.value)}
        placeholder="Rechercher par mot-clé, référence ou équipement…"
        aria-label="Rechercher"
      />
      {query && (
        <button className="search-input-clear" onClick={clear} aria-label="Effacer">
          {Icons.x(14)}
        </button>
      )}
    </div>
  );
}

// ── Active filter chips ──────────────────────────────────────────────────────

function ActiveFilterChips({ priceUnit }: { priceUnit: PriceUnit }) {
  const { items } = useCurrentRefinements();
  const { refine: clearAll, canRefine } = useClearRefinements();
  const chipItems = items
    .filter((item) => item.attribute !== "category" && item.attribute !== "transaction_types")
    .slice()
    .sort((a, b) => filterOrderIndex(a.attribute) - filterOrderIndex(b.attribute));

  if (!canRefine || chipItems.length === 0) return null;

  return (
    <div className="search-active-filters">
      {chipItems.flatMap((item) =>
        item.refinements.map((r) => (
          <button
            key={`${item.attribute}-${r.label}`}
            className="search-active-chip"
            onClick={() => item.refine(r)}
          >
            {refinementChipLabel(item.attribute, r, priceUnit)}
            <span className="search-active-chip-x" aria-hidden>×</span>
          </button>
        ))
      )}
      <button className="search-clear-all" onClick={clearAll}>
        Supprimer
      </button>
    </div>
  );
}

// ── Stats ────────────────────────────────────────────────────────────────────

function SearchStats() {
  const { results } = useInstantSearch();
  const nb = results?.nbHits ?? 0;
  const { hits: exhaustiveHits } = readExhaustive(results);
  return (
    <p className="listings-sub">
      {formatCount(nb, exhaustiveHits)} bien{nb !== 1 ? "s" : ""}
      {results?.query ? ` pour « ${results.query} »` : ""}
    </p>
  );
}

// ── Hits grid ────────────────────────────────────────────────────────────────

function HitsGrid({ priceUnit }: { priceUnit: PriceUnit }) {
  const { hits } = useHits<AlgoliaUnit & Record<string, unknown>>();
  const { results } = useInstantSearch();

  if (results && results.nbHits === 0) {
    return (
      <div className="listings-empty">
        <div className="listings-empty-icon" aria-hidden>{Icons.search(20)}</div>
        <h3 className="listings-empty-title">Aucun bien ne correspond à cette recherche</h3>
        <p className="listings-empty-sub">Modifiez votre requête ou élargissez vos filtres.</p>
      </div>
    );
  }

  return (
    <div className="listings-grid listings-grid--cards">
      {hits.map((hit) => (
        <AlgoliaHitCard key={hit.objectID} hit={hit} priceUnit={priceUnit} />
      ))}
    </div>
  );
}

// ── Pagination ───────────────────────────────────────────────────────────────

function SearchPagination() {
  const { currentRefinement, nbPages, refine, isFirstPage, isLastPage } = usePagination();
  if (nbPages <= 1) return null;

  return (
    <div className="listings-pagination">
      <button
        className="listings-pag-btn"
        onClick={() => refine(currentRefinement - 1)}
        disabled={isFirstPage}
        aria-label="Page précédente"
      >
        {Icons.chevLeft(16)}
      </button>
      <span className="listings-pag-label">
        Page {currentRefinement + 1} sur {nbPages}
      </span>
      <button
        className="listings-pag-btn"
        onClick={() => refine(currentRefinement + 1)}
        disabled={isLastPage}
        aria-label="Page suivante"
      >
        {Icons.chevRight(16)}
      </button>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SearchPage() {
  const [priceUnit, setPriceUnit] = useState<PriceUnit>("mois");

  return (
    <div className="app">
      <Sidebar />
      <div className="main">
        <TopBar />
        <div className="content">
          <div className="listings-shell">
            <InstantSearch
              searchClient={searchClient}
              indexName={INDEX_NAME}
              routing={searchRouting}
              initialUiState={{ [INDEX_NAME]: { menu: { category: "office" } } }}
              future={{ preserveSharedStateOnUnmount: true }}
            >
              <Configure hitsPerPage={12} />

              <div className="listings-page">
                <header className="listings-head">
                  <h1 className="listings-title">Recherche</h1>
                  <SearchStats />
                </header>

                <SearchInput />

                <SearchFilterBar
                  priceUnit={priceUnit}
                  onPriceUnitChange={setPriceUnit}
                />

                <ActiveFilterChips priceUnit={priceUnit} />
                <HitsGrid priceUnit={priceUnit} />
                <SearchPagination />
              </div>
            </InstantSearch>
          </div>
        </div>
      </div>
    </div>
  );
}
