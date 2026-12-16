import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { errorMessage } from "../errors";
import { Gate, PageShell, type Me } from "./PageShell";
import ConfirmDialog from "./ConfirmDialog";
import { fieldLabels, formatCoords, formatDate, showValue, statusLabel, textFieldOrder, type ChangeSet } from "./mapTool";

// Descrierea unei cereri de modificare: lista "camp: valoare propusa"
export function ChangeSummary({ changes }: { changes: ChangeSet }) {
  const rows: [string, string][] = textFieldOrder.filter((k) => changes[k] !== undefined).map((k) => [fieldLabels[k], showValue(k, changes[k])]);
  if (changes.lat !== undefined && changes.lng !== undefined) rows.push([fieldLabels.position, formatCoords({ lat: changes.lat, lng: changes.lng })]);
  return (
    <ul className="pg-changes">
      {rows.map(([label, value]) => (
        <li key={label}>
          <span className="muted">{label}:</span> {value}
        </li>
      ))}
    </ul>
  );
}

export function StatusBadge({ status }: { status: keyof typeof statusLabel }) {
  return <span className={`pg-badge pg-badge-${status}`}>{statusLabel[status]}</span>;
}

export default function AccountPage({ me }: { me: Me | null | undefined }) {
  return (
    <Gate me={me} need="user" title="Contul meu">
      {(user) => <Account me={user} />}
    </Gate>
  );
}

function Account({ me }: { me: Me }) {
  const checkins = useQuery(api.checkins.mine);
  const requests = useQuery(api.editRequests.mine);
  const claims = useQuery(api.owners.myClaims);
  const clear = useMutation(api.checkins.clearHistory);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function clearHistory() {
    setBusy(true);
    setError(null);
    try {
      await clear({});
      setConfirming(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell title="Contul meu" intro={`Conectat ca ${me.username}${me.role === "admin" ? " (administrator)" : ""}.`}>
      <section className="pg-section" aria-labelledby="acc-checkin">
        <h2 id="acc-checkin">Check-in</h2>
        {checkins === undefined ? (
          <p className="muted">Se încarcă...</p>
        ) : (
          <>
            {checkins.active ? (
              <p className="pg-highlight" role="status">
                Ești la <strong>{checkins.active.placeName}</strong> din {formatDate(checkins.active.createdAt)}; expiră la {formatDate(checkins.active.expiresAt)}
                {checkins.active.auto ? " (check-in automat)" : ""}.
              </p>
            ) : (
              <p className="muted">Nu ai un check-in activ.</p>
            )}
            <div className="pg-section-head">
              <h3>Istoric</h3>
              {checkins.history.length > 0 && (
                <button className="btn btn-ghost" onClick={() => setConfirming(true)}>
                  Șterge istoricul
                </button>
              )}
            </div>
            {checkins.history.length === 0 ? (
              <p className="muted">Istoricul e gol.</p>
            ) : (
              <ul className="pg-plain">
                {checkins.history.map((h) => (
                  <li key={h._id}>
                    <strong>{h.placeName}</strong> <span className="muted">· {formatDate(h.createdAt)}{h.auto ? " · automat" : ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section className="pg-section" aria-labelledby="acc-requests">
        <h2 id="acc-requests">Cererile mele de modificare</h2>
        {requests === undefined ? (
          <p className="muted">Se încarcă...</p>
        ) : requests.length === 0 ? (
          <p className="muted">Nu ai trimis nicio propunere. Deschide un loc pe hartă și alege „Propune o modificare”.</p>
        ) : (
          <ul className="pg-list">
            {requests.map((r) => (
              <li key={r._id} className="pg-item pg-item-col">
                <div className="pg-item-head">
                  <strong>{r.placeName}</strong>
                  <StatusBadge status={r.status} />
                </div>
                <ChangeSummary changes={r.changes as ChangeSet} />
                {r.message && <p className="muted">Mesajul tău: {r.message}</p>}
                <p className="muted">
                  Trimisă {formatDate(r.createdAt)}
                  {r.decidedAt && ` · decisă ${formatDate(r.decidedAt)}`}
                </p>
                {r.reason && <p className="pg-reason">Motiv: {r.reason}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="pg-section" aria-labelledby="acc-claims">
        <h2 id="acc-claims">Cererile mele de revendicare</h2>
        {claims === undefined ? (
          <p className="muted">Se încarcă...</p>
        ) : claims.length === 0 ? (
          <p className="muted">Nu ai cerut revendicarea niciunui loc.</p>
        ) : (
          <ul className="pg-list">
            {claims.map((c) => (
              <li key={c._id} className="pg-item pg-item-col">
                <div className="pg-item-head">
                  <strong>{c.placeName}</strong>
                  <StatusBadge status={c.status} />
                </div>
                <p className="muted">
                  Trimisă {formatDate(c.createdAt)}
                  {c.decidedAt && ` · decisă ${formatDate(c.decidedAt)}`}
                </p>
                {c.reason && <p className="pg-reason">Motiv: {c.reason}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {confirming && (
        <ConfirmDialog title="Ștergi istoricul?" confirmLabel="Șterge istoricul" danger busy={busy} error={error} onConfirm={() => void clearHistory()} onCancel={() => setConfirming(false)}>
          <p>Se șterg toate check-in-urile tale; dacă ai unul activ, se încheie. Nu se poate desface.</p>
        </ConfirmDialog>
      )}
    </PageShell>
  );
}
