import { lazy, Suspense, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { errorMessage } from "../errors";
import type { Place } from "../placeMeta";
import { Gate, PageShell, type Me } from "./PageShell";
import { LIMITS } from "./mapTool";

// statisticile locului (D10) se incarca separat, cu Chart.js
const PlaceStats = lazy(() => import("../dashboard/PlaceStats"));

type Props = { me: Me | null | undefined; onProposeEdit: (place: Place) => void };

export default function MyPlacesPage({ me, onProposeEdit }: Props) {
  return (
    <Gate me={me} need="owner" title="Locurile mele">
      {() => <MyPlaces onProposeEdit={onProposeEdit} />}
    </Gate>
  );
}

function MyPlaces({ onProposeEdit }: { onProposeEdit: (place: Place) => void }) {
  const places = useQuery(api.owners.myPlaces);
  return (
    <PageShell title="Locurile mele" intro="Editezi direct descrierea, programul, site-ul și anunțul. Numele, adresa și poziția se schimbă printr-o propunere către admin." wide>
      {places === undefined ? (
        <p className="muted">Se încarcă...</p>
      ) : places.length === 0 ? (
        <p className="pg-empty">Nu ai niciun loc.</p>
      ) : (
        places.map((p) => <OwnedPlace key={p._id} place={p} onProposeEdit={() => onProposeEdit(p)} />)
      )}
    </PageShell>
  );
}

function OwnedPlace({ place, onProposeEdit }: { place: Place; onProposeEdit: () => void }) {
  const update = useMutation(api.places.updateByOwner);
  const [description, setDescription] = useState(place.description ?? "");
  const [hours, setHours] = useState(place.openingHours ?? "");
  const [website, setWebsite] = useState(place.website ?? "");
  const [announcement, setAnnouncement] = useState(place.announcement ?? "");
  const [temp, setTemp] = useState(Boolean(place.temporarilyClosed));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await update({ placeId: place._id, description, openingHours: hours, website, announcement, temporarilyClosed: temp });
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const id = `mp-${place._id}`;
  return (
    <section className="pg-section pg-card" aria-labelledby={`${id}-title`}>
      <div className="pg-section-head">
        <div>
          <h2 id={`${id}-title`}>{place.name}</h2>
          <p className="muted">{place.address}</p>
        </div>
        <button className="btn btn-ghost" onClick={onProposeEdit}>
          Propune modificarea numelui, adresei sau poziției
        </button>
      </div>

      <form className="pg-form" onSubmit={onSubmit}>
        <div className="pg-field">
          <label htmlFor={`${id}-d`}>Descriere</label>
          <textarea id={`${id}-d`} className="input pg-textarea" rows={3} maxLength={LIMITS.description} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="pg-grid2">
          <div className="pg-field">
            <label htmlFor={`${id}-h`}>Program</label>
            <input id={`${id}-h`} className="input" maxLength={LIMITS.openingHours} value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
          <div className="pg-field">
            <label htmlFor={`${id}-w`}>Site</label>
            <input id={`${id}-w`} className="input" type="url" maxLength={LIMITS.website} placeholder="https://..." value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
        </div>
        <div className="pg-field">
          <label htmlFor={`${id}-a`}>Anunț pentru studenți</label>
          <textarea id={`${id}-a`} className="input pg-textarea" rows={2} maxLength={LIMITS.announcement} value={announcement} onChange={(e) => setAnnouncement(e.target.value)} />
        </div>
        <label className="pg-check">
          <input type="checkbox" checked={temp} onChange={(e) => setTemp(e.target.checked)} />
          <span>Închis temporar</span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {saved && <p className="pg-success" role="status">Modificările au fost salvate.</p>}
        <div className="pg-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Se salvează..." : "Salvează"}
          </button>
        </div>
      </form>

      <h3>Statistici</h3>
      <Suspense fallback={<p className="muted">Se încarcă statisticile...</p>}>
        <PlaceStats placeId={place._id} />
      </Suspense>
    </section>
  );
}
