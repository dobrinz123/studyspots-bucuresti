import { Icon, TypeIcon } from "./icons";
import {
  criteria,
  formatDistance,
  noFilters,
  overallScore,
  placeTypeKeys,
  placeTypes,
  type Filters,
  type Place,
} from "./placeMeta";

export type LocateState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "picking" }
  | { status: "located"; source: "gps" | "map" }
  | { status: "error"; message: string };

type Props = {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  places: Place[]; // deja filtrate si sortate
  total: number;
  distances: Map<string, number> | null;
  nearestId: string | null;
  selectedId: string | null;
  onSelectPlace: (place: Place) => void;
  locate: LocateState;
  onLocate: () => void;
  onPickOnMap: () => void;
  onClearLocation: () => void;
  routeCard?: React.ReactNode; // traseul pana la loc (cand stiu unde esti)
  onAddPlace?: () => void; // doar pentru admin: "Adauga loc"
  addPlaceActive?: boolean;
};

export default function Sidebar(props: Props) {
  const { filters, onFiltersChange, places, total, distances, nearestId, selectedId, onSelectPlace, routeCard, onAddPlace, addPlaceActive } = props;
  const ratingFilterOn = Object.values(filters.minRatings).some((v) => v > 0);
  const filtersOn = filters.type !== "all" || ratingFilterOn || filters.includeUnrated;

  return (
    <aside className="sidebar">
      {/* Locatia mea + cel mai apropiat loc */}
      <section className="card locate-card">
        <h2 className="card-title">Unde înveți azi?</h2>
        <LocateBox {...props} />
        {routeCard}
        {onAddPlace && (
          <button className="btn btn-ghost btn-block pg-add-place" onClick={onAddPlace} disabled={addPlaceActive}>
            <Icon name="pin" size={16} /> Adaugă loc (admin)
          </button>
        )}
      </section>

      {/* Filtre */}
      <section className="card">
        <div className="card-head">
          <h2 className="card-title">
            <Icon name="filter" size={16} /> Filtre
          </h2>
          {filtersOn && (
            <button className="link-button" onClick={() => onFiltersChange(noFilters)}>
              <Icon name="reset" size={14} /> Resetează
            </button>
          )}
        </div>

        <div className="chips" role="radiogroup" aria-label="Tipul locului">
          <button
            className={`chip ${filters.type === "all" ? "chip-active" : ""}`}
            onClick={() => onFiltersChange({ ...filters, type: "all" })}
            role="radio"
            aria-checked={filters.type === "all"}
          >
            Toate
          </button>
          {placeTypeKeys.map((t) => (
            <button
              key={t}
              className={`chip ${filters.type === t ? "chip-active" : ""}`}
              style={{ "--chip-color": placeTypes[t].color } as React.CSSProperties}
              onClick={() => onFiltersChange({ ...filters, type: t })}
              role="radio"
              aria-checked={filters.type === t}
            >
              <TypeIcon type={t} size={15} /> {placeTypes[t].plural}
            </button>
          ))}
        </div>

        <div className="sliders">
          {criteria.map((c) => {
            const value = filters.minRatings[c.key];
            return (
              <label key={c.key} className="slider-row" title={c.hint}>
                <span className="slider-label">{c.label}</span>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={0.5}
                  value={value}
                  style={{ "--fill": `${(value / 5) * 100}%` } as React.CSSProperties}
                  onChange={(e) =>
                    onFiltersChange({ ...filters, minRatings: { ...filters.minRatings, [c.key]: Number(e.target.value) } })
                  }
                />
                <span className={`slider-value ${value > 0 ? "on" : ""}`}>{value === 0 ? "oricât" : `≥ ${value}`}</span>
              </label>
            );
          })}
        </div>
        <label className="pg-check pg-unrated">
          <input
            type="checkbox"
            checked={filters.includeUnrated}
            onChange={(e) => onFiltersChange({ ...filters, includeUnrated: e.target.checked })}
          />
          <span>Include locurile fără recenzii</span>
        </label>
        <p className="hint">
          {ratingFilterOn
            ? "Locurile fără recenzii nu au încă note, așa că sunt ascunse când filtrezi după rating. Bifează opțiunea ca să le vezi și pe ele."
            : "Locurile fără recenzii nu au încă note; opțiunea contează doar când filtrezi după rating."}
        </p>
      </section>

      {/* Lista de locuri */}
      <section className="results">
        <div className="results-head">
          <h2>{places.length === total ? `${total} locuri` : `${places.length} din ${total} locuri`}</h2>
          <span className="muted">{distances ? "după distanță" : "după rating"}</span>
        </div>
        {places.length === 0 ? (
          <div className="empty">
            Niciun loc nu se potrivește filtrelor.
            {filtersOn && (
              <button className="link-button" onClick={() => onFiltersChange(noFilters)}>
                Resetează filtrele
              </button>
            )}
          </div>
        ) : (
          <ul className="place-list">
            {places.map((p) => {
              const score = overallScore(p);
              const km = distances?.get(p._id);
              return (
                <li key={p._id}>
                  <button
                    className={`place-item ${p._id === selectedId ? "selected" : ""}`}
                    onClick={() => onSelectPlace(p)}
                  >
                    <span className="type-dot" style={{ background: placeTypes[p.type].color }}>
                      <TypeIcon type={p.type} size={16} />
                    </span>
                    <span className="place-main">
                      <span className="place-name">{p.name}</span>
                      <span className="place-sub">
                        {placeTypes[p.type].label}
                        {p.address && ` · ${p.address}`}
                      </span>
                      {p._id === nearestId && <span className="tag">Cel mai aproape</span>}
                      {p.permanentlyClosed ? (
                        <span className="pg-status pg-status-closed">Închis definitiv</span>
                      ) : p.temporarilyClosed ? (
                        <span className="pg-status pg-status-temp">Închis temporar</span>
                      ) : null}
                      {(p.checkInsNow ?? 0) > 0 && (
                        <span className="pg-status pg-status-now">
                          {p.checkInsNow} {p.checkInsNow === 1 ? "student" : "studenți"} acum
                        </span>
                      )}
                    </span>
                    <span className="place-side">
                      {score !== null ? (
                        <span className="score">
                          <Icon name="star" size={13} className="star" /> {score.toFixed(1)}
                        </span>
                      ) : (
                        <span className="score score-new">nou</span>
                      )}
                      {km !== undefined && <span className="distance">{formatDistance(km)}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
}

function LocateBox({ locate, onLocate, onPickOnMap, onClearLocation }: Props) {
  switch (locate.status) {
    case "locating":
      return <p className="locate-status"><span className="spinner" /> Caut locația ta...</p>;
    case "picking":
      return (
        <div className="locate-status">
          <p>Dă click pe hartă acolo unde ești.</p>
          <button className="link-button" onClick={onClearLocation}>Anulează</button>
        </div>
      );
    case "located":
      return (
        <div className="locate-status">
          <p>
            <Icon name="locate" size={16} /> {locate.source === "gps" ? "Locația ta e pe hartă." : "Ai ales poziția pe hartă."}
          </p>
          <div className="locate-actions">
            <button className="link-button" onClick={onPickOnMap}>Mută pe hartă</button>
            <button className="link-button" onClick={onClearLocation}>Șterge</button>
          </div>
        </div>
      );
    default:
      return (
        <>
          <p className="card-text">Găsește cel mai apropiat loc care respectă filtrele tale.</p>
          <button className="btn btn-primary btn-block" onClick={onLocate}>
            <Icon name="locate" size={18} /> Folosește locația mea
          </button>
          <button className="link-button center" onClick={onPickOnMap}>
            sau alege un punct pe hartă
          </button>
          {locate.status === "error" && <p className="error">{locate.message}</p>}
        </>
      );
  }
}
