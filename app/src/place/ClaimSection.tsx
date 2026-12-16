import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Place } from "../placeMeta";
import { errorMessage } from "../errors";
import { ExtraIcon } from "./extraIcons";
import { formatDate } from "./format";

const MIN = 10;
const MAX = 1000;

// Revendicarea locului (F13) si starea cererii; pentru proprietar, legatura spre gestionare.
export default function ClaimSection({
  place,
  meId,
  onOpenMyPlaces,
}: {
  place: Place;
  meId: string;
  onOpenMyPlaces?: () => void;
}) {
  const claims = useQuery(api.owners.myClaims);
  const requestClaim = useMutation(api.owners.requestClaim);
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (place.ownerId === meId) {
    return (
      <section className="details-section" aria-label="Proprietar">
        <p className="owner-note">
          <ExtraIcon name="store" size={16} /> Ești proprietarul acestui loc
        </p>
        {onOpenMyPlaces && (
          <button type="button" className="btn btn-ghost" onClick={onOpenMyPlaces}>
            Gestionează locul
          </button>
        )}
      </section>
    );
  }
  if (place.ownerId !== undefined) return null;

  const claim = claims?.find((c) => c.placeId === place._id);
  const pending = claim?.status === "pending";

  const message = `Funcția în local: ${role.trim()}\nContact: ${contact.trim()}`;
  const tooShort = message.length < MIN;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!role.trim() || !contact.trim()) {
      setError("Completează funcția în local și un contact.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestClaim({ placeId: place._id, message });
      setSent(true);
      setOpen(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="details-section" aria-label="Revendică locul">
      {sent && <p className="success">Cererea a fost trimisă; un administrator o va verifica.</p>}
      {claim && (
        <p className={`claim-status claim-${claim.status}`}>
          {claim.status === "pending" && <>Cerere de revendicare în așteptare (trimisă pe {formatDate(claim.createdAt)}).</>}
          {claim.status === "approved" && <>Cererea ta a fost aprobată.</>}
          {claim.status === "rejected" && (
            <>
              Cererea ta a fost respinsă{claim.decidedAt ? ` pe ${formatDate(claim.decidedAt)}` : ""}
              {claim.reason ? `: ${claim.reason}` : "."}
            </>
          )}
        </p>
      )}
      {!pending && !sent && !open && (
        <button type="button" className="link-button" onClick={() => setOpen(true)} aria-expanded={false}>
          <ExtraIcon name="store" size={14} /> {claim?.status === "rejected" ? "Trimite o nouă cerere" : "Revendică locul"}
        </button>
      )}
      {open && (
        <form className="claim-form" onSubmit={(e) => void submit(e)}>
          <p className="muted">Ești proprietarul sau administratorul acestui loc? Spune-ne cine ești; un administrator verifică cererea.</p>
          <label className="field">
            <span>Funcția ta în local</span>
            <input
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              maxLength={200}
              placeholder="ex. proprietar, manager"
              autoFocus
            />
          </label>
          <label className="field">
            <span>Contact (telefon sau email)</span>
            <input className="input" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={300} />
          </label>
          <span className="muted counter">
            {message.length}/{MAX} · minimum {MIN} caractere
          </span>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary btn-small" disabled={busy || tooShort}>
              {busy ? "Se trimite..." : "Trimite cererea"}
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setOpen(false)}>
              Anulează
            </button>
          </div>
        </form>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
