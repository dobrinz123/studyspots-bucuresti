import { useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Icon, TypeIcon } from "./icons";
import { criteria, formatDistance, overallScore, placeTypes, type Place } from "./placeMeta";
import CheckInSection from "./place/CheckInSection";
import ClaimSection from "./place/ClaimSection";
import FavoriteButton from "./place/FavoriteButton";
import Reviews from "./place/Reviews";
import { ExtraIcon } from "./place/extraIcons";
import { safeWebsite } from "./place/format";

type Props = {
  place: Place;
  distanceKm?: number;
  isNearest: boolean;
  isRouteTarget: boolean;
  canRoute: boolean; // fara cheie ArcGIS nu se pot calcula trasee
  onRoute: () => void;
  onClose: () => void;
  onProposeEdit?: () => void; // butonul "Propune o modificare" (doar autentificat)
  adminActions?: React.ReactNode; // butoanele adminului, puse in sectiunea "Administrare"
  onOpenMyPlaces?: () => void; // pentru proprietar: "Gestioneaza locul"
};

// Cardul cu detaliile locului selectat si media pe fiecare criteriu.
export default function PlaceDetails({
  place,
  distanceKm,
  isNearest,
  isRouteTarget,
  canRoute,
  onRoute,
  onClose,
  onProposeEdit,
  adminActions,
  onOpenMyPlaces,
}: Props) {
  const me = useQuery(api.users.me);
  const signedIn = me != null;
  const website = place.website ? safeWebsite(place.website) : null;
  const type = placeTypes[place.type];
  const score = overallScore(place);

  // Escape inchide panoul, dar nu cand focusul e in bara de sus (meniul contului are propriul Escape),
  // intr-un camp de formular (textul scris nu se pierde) sau cand e deschisa o fereastra de confirmare.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest(".topbar, input, textarea, select, [contenteditable='true']")) return;
      if (document.querySelector("[aria-modal='true']")) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <article className="details" style={{ "--type-color": type.color } as React.CSSProperties}>
      <header className="details-header">
        <span className="details-icon">
          <TypeIcon type={place.type} size={22} />
        </span>
        <div className="details-heading">
          <span className="details-type">{type.label}</span>
          <h2>{place.name}</h2>
        </div>
        {signedIn && <FavoriteButton placeId={place._id} name={place.name} />}
        <button className="icon-button" onClick={onClose} aria-label="Închide">
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className="details-body">
        {place.permanentlyClosed ? (
          <div className="status-banner status-closed" role="status">
            <ExtraIcon name="alert" size={16} /> Închis definitiv
          </div>
        ) : place.temporarilyClosed ? (
          <div className="status-banner status-temp" role="status">
            <ExtraIcon name="alert" size={16} /> Închis temporar
          </div>
        ) : null}
        {place.announcement && (
          <div className="announcement">
            <ExtraIcon name="megaphone" size={16} />
            <div>
              <strong>{place.ownerId ? "Anunțul proprietarului" : "Anunț"}</strong>
              <p>{place.announcement}</p>
            </div>
          </div>
        )}
        <ul className="details-facts">
          {place.address && (
            <li>
              <Icon name="pin" size={16} /> {place.address}
            </li>
          )}
          {place.openingHours && (
            <li>
              <Icon name="clock" size={16} /> {place.openingHours}
            </li>
          )}
          {distanceKm !== undefined && (
            <li>
              <Icon name="locate" size={16} /> la {formatDistance(distanceKm)} de tine
              {isNearest && <span className="tag">Cel mai aproape</span>}
            </li>
          )}
        </ul>
        {website && (
          <p className="details-website">
            <a href={website.href} target="_blank" rel="noopener noreferrer">
              <ExtraIcon name="external" size={14} /> {website.label}
              <span className="visually-hidden"> (se deschide într-o filă nouă)</span>
            </a>
          </p>
        )}
        {place.description && <p className="details-description">{place.description}</p>}

        {canRoute && (
          <button className="btn btn-primary btn-block details-route" onClick={onRoute} disabled={isRouteTarget}>
            <Icon name="route" size={16} /> {isRouteTarget ? "Traseul e afișat pe hartă" : "Traseu până aici"}
          </button>
        )}

        <section className="details-ratings">
          <div className="overall">
            {score !== null ? (
              <>
                <span className="overall-score">{score.toFixed(1)}</span>
                <span>
                  <Stars value={score} />
                  <span className="muted">
                    {place.reviewCount} {place.reviewCount === 1 ? "recenzie" : "recenzii"}
                  </span>
                </span>
              </>
            ) : (
              <span className="muted">Nicio recenzie încă. Fii primul care evaluează locul!</span>
            )}
          </div>

          {score !== null &&
            criteria.map((c) => {
              const value = place.avgRatings[c.key];
              return (
                <div key={c.key} className="rating-row" title={c.hint}>
                  <span className="rating-label">{c.label}</span>
                  <span className="rating-bar">
                    <span style={{ width: `${(value / 5) * 100}%` }} />
                  </span>
                  <span className="rating-value">{value.toFixed(1)}</span>
                </div>
              );
            })}
        </section>

        <CheckInSection place={place} signedIn={signedIn} />

        <Reviews place={place} me={me} />

        {me && <ClaimSection place={place} meId={me._id} onOpenMyPlaces={onOpenMyPlaces} />}

        {signedIn && onProposeEdit && (
          <section className="details-section" aria-label="Propune o modificare">
            <button type="button" className="btn btn-ghost btn-block" onClick={onProposeEdit}>
              Propune o modificare
            </button>
            <p className="muted">Un administrator verifică propunerea înainte să apară pe hartă.</p>
          </section>
        )}

        {adminActions && (
          <section className="details-section" aria-labelledby="admin-title">
            <h3 id="admin-title">Administrare</h3>
            <div className="admin-actions">{adminActions}</div>
          </section>
        )}
      </div>
    </article>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} din 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="star-slot">
          <Icon name="star" size={16} className="star-empty" />
          <span className="star-fill" style={{ width: `${Math.max(0, Math.min(1, value - i + 1)) * 100}%` }}>
            <Icon name="star" size={16} className="star" />
          </span>
        </span>
      ))}
    </span>
  );
}
