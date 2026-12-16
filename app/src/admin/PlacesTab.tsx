import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { placeTypes } from "../placeMeta";
import type { AdminNav } from "./AdminPage";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const SHOWN = 50;

export default function PlacesTab({ nav }: { nav: AdminNav }) {
  const places = useQuery(api.places.list);
  const [query, setQuery] = useState("");
  const found = useMemo(() => {
    if (!places) return [];
    const q = norm(query.trim());
    return places.filter((p) => norm(p.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  }, [places, query]);

  return (
    <>
      <div className="pg-section-head">
        <div className="pg-field pg-grow">
          <label htmlFor="pl-search">Caută un loc după nume</label>
          <input id="pl-search" className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="de ex. Biblioteca" />
        </div>
        <button className="btn btn-primary" onClick={nav.onAddPlace}>
          Adaugă loc
        </button>
      </div>
      {places === undefined ? (
        <p className="muted">Se încarcă...</p>
      ) : found.length === 0 ? (
        <p className="pg-empty">Niciun loc nu se potrivește.</p>
      ) : (
        <>
          <p className="muted pg-intro" role="status">
            {found.length} {found.length === 1 ? "loc" : "locuri"}
            {found.length > SHOWN && ` (primele ${SHOWN})`}
          </p>
          <ul className="pg-list">
            {found.slice(0, SHOWN).map((p) => (
              <li key={p._id} className="pg-item" data-testid="admin-place">
                <div className="pg-item-main">
                  <strong>{p.name}</strong>
                  <span className="muted">
                    {placeTypes[p.type].label}
                    {p.address && ` · ${p.address}`}
                  </span>
                  <span className="pg-item-meta">
                    {p.permanentlyClosed && <span className="pg-status pg-status-closed">Închis definitiv</span>}
                    {p.temporarilyClosed && !p.permanentlyClosed && <span className="pg-status pg-status-temp">Închis temporar</span>}
                  </span>
                </div>
                <div className="pg-item-actions">
                  <button className="btn btn-ghost" onClick={() => nav.onShowOnMap(p._id)}>
                    Arată pe hartă
                  </button>
                  <button className="btn btn-ghost" onClick={() => nav.onEditPlace(p._id)}>
                    Editează
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
