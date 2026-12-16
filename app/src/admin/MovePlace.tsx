import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { errorMessage } from "../errors";
import { distanceM, formatMeters, type LatLng, type Place } from "../placeMeta";
import { formatCoords } from "../pages/mapTool";

type Props = { place: Place; position: LatLng | null; onPickAgain: () => void; onDone: () => void; onCancel: () => void };

// "Mută pe hartă" (admin): confirmarea mutarii dupa ce adminul a dat click pe pozitia noua.
export default function MovePlace({ place, position, onPickAgain, onDone, onCancel }: Props) {
  const update = useMutation(api.places.update);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (!position) return;
    setBusy(true);
    setError(null);
    try {
      await update({ placeId: place._id, lat: position.lat, lng: position.lng });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pg-form">
      {position ? (
        <>
          <p>
            Muți <strong>{place.name}</strong> la {formatCoords(position)}, la <strong>{formatMeters(distanceM({ lat: place.lat, lng: place.lng }, position))}</strong> de poziția actuală?
          </p>
          <p className="muted">Pinul nou apare pe hartă ca marcaj punctat, legat de cel actual.</p>
        </>
      ) : (
        <p>Alege pe hartă noua poziție a locului.</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="pg-actions">
        <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          Anulează
        </button>
        <button className="btn btn-ghost" onClick={onPickAgain} disabled={busy}>
          Alege din nou
        </button>
        <button className="btn btn-primary" onClick={confirm} disabled={busy || !position}>
          {busy ? "Se mută..." : "Confirmă mutarea"}
        </button>
      </div>
    </div>
  );
}
