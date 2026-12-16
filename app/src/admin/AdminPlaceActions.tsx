import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { errorMessage } from "../errors";
import type { Place } from "../placeMeta";
import ConfirmDialog from "../pages/ConfirmDialog";

type Props = { place: Place; onEdit: () => void; onMove: () => void; onDeleted: () => void };

// Butoanele adminului din panoul locului (se dau lui PlaceDetails prin `adminActions`).
export default function AdminPlaceActions({ place, onEdit, onMove, onDeleted }: Props) {
  const remove = useMutation(api.places.remove);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doDelete() {
    setBusy(true);
    setError(null);
    try {
      await remove({ placeId: place._id });
      setConfirming(false);
      onDeleted();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pg-row pg-admin-actions">
      <button className="btn btn-ghost" onClick={onEdit}>
        Editează
      </button>
      <button className="btn btn-ghost" onClick={onMove}>
        Mută pe hartă
      </button>
      <button className="btn pg-danger-outline" onClick={() => setConfirming(true)}>
        Șterge
      </button>
      {confirming && (
        <ConfirmDialog
          title="Ștergi locul?"
          confirmLabel="Șterge definitiv"
          danger
          busy={busy}
          error={error}
          onConfirm={doDelete}
          onCancel={() => {
            setConfirming(false);
            setError(null);
          }}
        >
          <p>
            Ștergi definitiv <strong>„{place.name}”</strong>? Dispar și recenziile, favoritele, check-in-urile și cererile legate de el. Nu se poate desface.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
