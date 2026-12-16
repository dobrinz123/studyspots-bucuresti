import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { errorMessage } from "../errors";
import type { LatLng, Place } from "../placeMeta";
import { LIMITS, textFieldOrder } from "./mapTool";
import { PlaceFields, PositionField } from "./PlaceFields";
import { fieldsOf, type PlaceFieldValues } from "./placeFieldValues";

type Props = {
  place: Place;
  position: LatLng | null;
  onPickPosition: () => void;
  onClearPosition: () => void;
  onDone: () => void;
  onCancel: () => void;
};

// Cererea unui utilizator catre admin de a modifica un loc (inclusiv mutarea pinului). Trimite doar campurile schimbate.
export default function EditRequestForm({ place, position, onPickPosition, onClearPosition, onDone, onCancel }: Props) {
  const submit = useMutation(api.editRequests.submit);
  const initial = fieldsOf(place);
  const [values, setValues] = useState<PlaceFieldValues>(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const changes: Record<string, string | number> = {};
    for (const key of textFieldOrder) {
      const value = values[key].trim();
      if (value !== initial[key].trim()) changes[key] = value;
    }
    if (position) {
      changes.lat = position.lat;
      changes.lng = position.lng;
    }
    if (Object.keys(changes).length === 0) {
      setError("Nu ai schimbat nimic");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submit({ placeId: place._id, changes: changes as never, message });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="pg-form">
        <p className="pg-success" role="status">
          Propunerea a fost trimisă. O vezi în <a href="#/cont">Contul meu</a>.
        </p>
        <button className="btn btn-primary" onClick={onDone}>
          Gata
        </button>
      </div>
    );
  }

  return (
    <form className="pg-form" onSubmit={onSubmit}>
      <p className="muted">Schimbă ce nu e corect; adminul verifică propunerea înainte să o aplice. Trimitem doar câmpurile modificate.</p>
      <PlaceFields idPrefix="er" values={values} onChange={setValues} />
      <PositionField current={{ lat: place.lat, lng: place.lng }} next={position} onPick={onPickPosition} onClear={onClearPosition} label="Poziția locului" />
      <div className="pg-field">
        <label htmlFor="er-message">Mesaj pentru admin (opțional)</label>
        <textarea id="er-message" className="input pg-textarea" rows={2} maxLength={LIMITS.message} value={message} onChange={(e) => setMessage(e.target.value)} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="pg-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          Anulează
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Se trimite..." : "Trimite propunerea"}
        </button>
      </div>
    </form>
  );
}
