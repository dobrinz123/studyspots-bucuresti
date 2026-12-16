import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Icon, TypeIcon } from "../icons";
import { errorMessage } from "../errors";
import { overallScore, placeTypes } from "../placeMeta";
import { Gate, PageShell, type Me } from "./PageShell";

type Props = { me: Me | null | undefined; onShowOnMap: (placeId: Id<"places">) => void };

export default function FavoritesPage({ me, onShowOnMap }: Props) {
  return (
    <Gate me={me} need="user" title="Favorite">
      {() => <Favorites onShowOnMap={onShowOnMap} />}
    </Gate>
  );
}

function Favorites({ onShowOnMap }: { onShowOnMap: (placeId: Id<"places">) => void }) {
  const favorites = useQuery(api.favorites.mine);
  const toggle = useMutation(api.favorites.toggle);
  const [error, setError] = useState<string | null>(null);

  async function remove(placeId: Id<"places">) {
    setError(null);
    try {
      await toggle({ placeId });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <PageShell title="Favorite" intro="Locurile pe care le-ai salvat. Pe hartă sunt marcate cu contur auriu.">
      {error && <p className="error" role="alert">{error}</p>}
      {favorites === undefined ? (
        <p className="muted">Se încarcă...</p>
      ) : favorites.length === 0 ? (
        <p className="pg-empty">Nu ai niciun favorit încă. Deschide un loc pe hartă și apasă inima ca să-l salvezi aici.</p>
      ) : (
        <ul className="pg-list">
          {favorites.map((p) => {
            const score = overallScore(p);
            return (
              <li key={p._id} className="pg-item">
                <span className="type-dot" style={{ background: placeTypes[p.type].color }}>
                  <TypeIcon type={p.type} size={16} />
                </span>
                <div className="pg-item-main">
                  <strong>{p.name}</strong>
                  <span className="muted">
                    {placeTypes[p.type].label}
                    {p.address && ` · ${p.address}`}
                  </span>
                  <span className="pg-item-meta">
                    {score !== null ? (
                      <span className="score">
                        <Icon name="star" size={13} className="star" /> {score.toFixed(1)} · {p.reviewCount} {p.reviewCount === 1 ? "recenzie" : "recenzii"}
                      </span>
                    ) : (
                      <span className="muted">Fără recenzii încă</span>
                    )}
                    {p.permanentlyClosed && <span className="pg-status pg-status-closed">Închis definitiv</span>}
                    {p.temporarilyClosed && !p.permanentlyClosed && <span className="pg-status pg-status-temp">Închis temporar</span>}
                  </span>
                </div>
                <div className="pg-item-actions">
                  <button className="btn btn-primary" onClick={() => onShowOnMap(p._id)}>
                    Arată pe hartă
                  </button>
                  <button className="btn btn-ghost" onClick={() => void remove(p._id)}>
                    Scoate din favorite
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
