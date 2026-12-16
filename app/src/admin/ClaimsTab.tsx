import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { errorMessage } from "../errors";
import ConfirmDialog from "../pages/ConfirmDialog";
import { LIMITS, formatDate } from "../pages/mapTool";

export default function ClaimsTab() {
  const claims = useQuery(api.owners.pendingClaims);
  const owned = useQuery(api.owners.ownedPlaces);

  return (
    <>
      <section className="pg-section" aria-labelledby="cl-pending">
        <h2 id="cl-pending">Cereri de revendicare în așteptare</h2>
        {claims === undefined ? (
          <p className="muted">Se încarcă...</p>
        ) : claims.length === 0 ? (
          <p className="pg-empty">Nicio revendicare în așteptare.</p>
        ) : (
          <ul className="pg-list">
            {claims.map((c) => (
              <ClaimCard key={c._id} claim={c} />
            ))}
          </ul>
        )}
      </section>
      <section className="pg-section" aria-labelledby="cl-owned">
        <h2 id="cl-owned">Locuri cu proprietar</h2>
        {owned === undefined ? (
          <p className="muted">Se încarcă...</p>
        ) : owned.length === 0 ? (
          <p className="muted">Niciun loc nu are încă proprietar.</p>
        ) : (
          <ul className="pg-list">
            {owned.map((p) => (
              <OwnedRow key={p._id} place={p} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

type Claim = NonNullable<ReturnType<typeof useQuery<typeof api.owners.pendingClaims>>>[number];

function ClaimCard({ claim: c }: { claim: Claim }) {
  const decide = useMutation(api.owners.decideClaim);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(approve: boolean) {
    setBusy(true);
    setError(null);
    try {
      await decide({ claimId: c._id as Id<"ownerClaims">, approve, ...(reason.trim() ? { reason } : {}) });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <li className="pg-item pg-item-col" data-testid="claim">
      <div className="pg-item-head">
        <strong>{c.placeName}</strong>
        <span className="muted">
          {c.username} · {formatDate(c.createdAt)}
        </span>
      </div>
      {c.placeAddress && <p className="muted">{c.placeAddress}</p>}
      <p className="pg-quote">„{c.message}”</p>
      <div className="pg-field">
        <label htmlFor={`cr-${c._id}`}>Motiv (opțional)</label>
        <input id={`cr-${c._id}`} className="input" maxLength={LIMITS.reason} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="pg-actions">
        <button className="btn btn-ghost" onClick={() => void act(false)} disabled={busy}>
          Respinge
        </button>
        <button className="btn btn-primary" onClick={() => void act(true)} disabled={busy}>
          Aprobă
        </button>
      </div>
    </li>
  );
}

type OwnedPlace = NonNullable<ReturnType<typeof useQuery<typeof api.owners.ownedPlaces>>>[number];

function OwnedRow({ place }: { place: OwnedPlace }) {
  const revoke = useMutation(api.owners.revoke);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doRevoke() {
    setBusy(true);
    setError(null);
    try {
      await revoke({ placeId: place._id });
      setConfirming(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="pg-item">
      <div className="pg-item-main">
        <strong>{place.name}</strong>
        <span className="muted">
          {place.address ? `${place.address} · ` : ""}proprietar: {place.ownerUsername}
        </span>
      </div>
      <div className="pg-item-actions">
        <button className="btn pg-danger-outline" onClick={() => setConfirming(true)}>
          Revocă
        </button>
      </div>
      {confirming && (
        <ConfirmDialog title="Revoci proprietarul?" confirmLabel="Revocă" danger busy={busy} error={error} onConfirm={() => void doRevoke()} onCancel={() => setConfirming(false)}>
          <p>
            Proprietarul actual (<strong>{place.ownerUsername}</strong>) pierde accesul la <strong>„{place.name}”</strong>. Poate cere din nou revendicarea.
          </p>
        </ConfirmDialog>
      )}
    </li>
  );
}
