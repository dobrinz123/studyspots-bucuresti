import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Place } from "../placeMeta";
import { errorMessage } from "../errors";
import { ExtraIcon } from "./extraIcons";
import { crowdLabels, crowdWord, formatTime, studentsText } from "./format";

// Pozitia GPS reala, proaspata (nu pozitia aleasa pe harta).
function freshPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Browserul nu poate afla locația."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? "Nu ai permis accesul la locație. Activează-l în browser ca să faci check-in."
              : "Nu am putut afla locația ta. Încearcă din nou.",
          ),
        ),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  });
}

// "Acum" (cati studenti sunt aici) + check-in / check-out.
export default function CheckInSection({ place, signedIn }: { place: Place; signedIn: boolean }) {
  const now = useQuery(api.checkins.placeNow, { placeId: place._id });
  const mine = useQuery(api.checkins.mine, signedIn ? {} : "skip");
  const checkIn = useMutation(api.checkins.checkIn);
  const checkOut = useMutation(api.checkins.checkOut);
  const [crowd, setCrowd] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closed = place.permanentlyClosed || place.temporarilyClosed;
  const active = mine?.active ?? null;
  const here = active !== null && active.placeId === place._id;
  const elsewhere = active !== null && !here;

  async function doCheckIn() {
    setBusy(true);
    setError(null);
    try {
      const pos = await freshPosition();
      await checkIn({ placeId: place._id, lat: pos.lat, lng: pos.lng, ...(crowd > 0 ? { crowdNow: crowd } : {}) });
    } catch (e) {
      setError(e instanceof Error && !("data" in e) ? e.message : errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function doCheckOut() {
    setBusy(true);
    setError(null);
    try {
      await checkOut({});
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="details-section" aria-labelledby="now-title">
      <h3 id="now-title">Acum</h3>
      <p className="now-line" aria-live="polite">
        <ExtraIcon name="users" size={16} />
        <span>
          {now === undefined ? "Se încarcă..." : studentsText(now.count)}
          {now && now.count > 0 && now.crowdAvg !== null && (
            <span className="muted">
              {" "}
              · aglomerare raportată: {crowdWord(now.crowdAvg)} ({now.crowdAvg.toFixed(1)}/5)
            </span>
          )}
        </span>
      </p>

      {!signedIn ? (
        <p className="muted">Intră în cont ca să faci check-in.</p>
      ) : here && active ? (
        <div className="checkin-active">
          <p>
            <ExtraIcon name="check" size={16} /> Ești aici de la <strong>{formatTime(active.createdAt)}</strong> (expiră la{" "}
            <strong>{formatTime(active.expiresAt)}</strong>)
            {active.auto && <span className="tag tag-soft">automat</span>}
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => void doCheckOut()} disabled={busy}>
            Check-out
          </button>
        </div>
      ) : (
        <div className="checkin-form">
          {elsewhere && active && (
            <p className="muted">
              Ai deja check-in la <strong>{active.placeName}</strong>; un check-in nou îl închide pe cel vechi.
            </p>
          )}
          <label className="field field-inline">
            <span>Cât de aglomerat e acum? (opțional)</span>
            <select
              className="input"
              value={crowd}
              onChange={(e) => setCrowd(Number(e.target.value))}
              disabled={busy || closed}
            >
              <option value={0}>Nu spun</option>
              {[1, 2, 3, 4, 5].map((i) => (
                <option key={i} value={i}>
                  {i} – {crowdLabels[i]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => void doCheckIn()}
            disabled={busy || closed}
            aria-describedby={closed ? "checkin-closed" : undefined}
          >
            <ExtraIcon name="check" size={16} /> {busy ? "Se verifică poziția..." : "Check-in aici"}
          </button>
          {closed && (
            <p id="checkin-closed" className="muted">
              Check-in nu e disponibil: locul este închis.
            </p>
          )}
        </div>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
