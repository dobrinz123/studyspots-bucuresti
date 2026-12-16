import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { errorMessage } from "../errors";
import type { LatLng, Place } from "../placeMeta";
import { LIMITS } from "../pages/mapTool";
import { PlaceFields, PositionField } from "../pages/PlaceFields";
import { emptyFields, fieldsOf, type PlaceFieldValues } from "../pages/placeFieldValues";

type Props = {
  place: Place | null; // null = loc nou
  position: LatLng | null;
  onPickPosition: () => void;
  onClearPosition: () => void;
  onDone: (placeId: Id<"places">) => void;
  onCancel: () => void;
};

// Formularul adminului: adaugare (places:create) sau editare completa (places:update), cu anunt si stari "inchis".
export default function PlaceEditForm({ place, position, onPickPosition, onClearPosition, onDone, onCancel }: Props) {
  const create = useMutation(api.places.create);
  const update = useMutation(api.places.update);
  const [values, setValues] = useState<PlaceFieldValues>(place ? fieldsOf(place) : emptyFields);
  const [announcement, setAnnouncement] = useState(place?.announcement ?? "");
  const [temp, setTemp] = useState(Boolean(place?.temporarilyClosed));
  const [perm, setPerm] = useState(Boolean(place?.permanentlyClosed));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (place === null) {
        if (!position) {
          setError("Alege poziția locului pe hartă");
          return;
        }
        const id = await create({
          name: values.name,
          type: values.type,
          address: values.address,
          lat: position.lat,
          lng: position.lng,
          description: values.description,
          openingHours: values.openingHours,
          ...(values.website.trim() ? { website: values.website } : {}),
        });
        onDone(id);
      } else {
        await update({
          placeId: place._id,
          ...values,
          ...(position ? { lat: position.lat, lng: position.lng } : {}),
          announcement,
          temporarilyClosed: temp,
          permanentlyClosed: perm,
        });
        onDone(place._id);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="pg-form" onSubmit={onSubmit}>
      <PlaceFields idPrefix="pe" values={values} onChange={setValues} />
      <PositionField
        current={place ? { lat: place.lat, lng: place.lng } : null}
        next={position}
        onPick={onPickPosition}
        onClear={onClearPosition}
        label={place ? "Poziția locului" : "Poziția pe hartă (obligatorie)"}
      />
      {place && (
        <>
          <div className="pg-field">
            <label htmlFor="pe-announcement">Anunț</label>
            <textarea id="pe-announcement" className="input pg-textarea" rows={2} maxLength={LIMITS.announcement} value={announcement} onChange={(e) => setAnnouncement(e.target.value)} />
          </div>
          <label className="pg-check">
            <input type="checkbox" checked={temp} onChange={(e) => setTemp(e.target.checked)} />
            <span>Închis temporar</span>
          </label>
          <label className="pg-check">
            <input type="checkbox" checked={perm} onChange={(e) => setPerm(e.target.checked)} />
            <span>Închis definitiv</span>
          </label>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="pg-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          Anulează
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Se salvează..." : place ? "Salvează" : "Adaugă locul"}
        </button>
      </div>
    </form>
  );
}
