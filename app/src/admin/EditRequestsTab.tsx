import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { errorMessage } from "../errors";
import { distanceM, formatMeters } from "../placeMeta";
import { fieldLabels, formatCoords, formatDate, showValue, textFieldOrder, LIMITS, type ChangeSet } from "../pages/mapTool";
import type { AdminNav } from "./AdminPage";

type Request = NonNullable<ReturnType<typeof useQuery<typeof api.editRequests.pending>>>[number];

export default function EditRequestsTab({ nav }: { nav: AdminNav }) {
  const requests = useQuery(api.editRequests.pending);
  if (requests === undefined) return <p className="muted">Se încarcă...</p>;
  if (requests.length === 0) return <p className="pg-empty">Nicio cerere de modificare în așteptare.</p>;
  return (
    <ul className="pg-list">
      {requests.map((r) => (
        <RequestCard key={r._id} request={r} nav={nav} />
      ))}
    </ul>
  );
}

function RequestCard({ request: r, nav }: { request: Request; nav: AdminNav }) {
  const decide = useMutation(api.editRequests.decide);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changes = r.changes as ChangeSet;
  const current = r.current as ChangeSet;
  const rows = textFieldOrder.filter((k) => changes[k] !== undefined).map((k) => ({ label: fieldLabels[k], now: showValue(k, current[k]), next: showValue(k, changes[k]) }));
  const moved = changes.lat !== undefined && changes.lng !== undefined && current.lat !== undefined && current.lng !== undefined;
  const from = moved ? { lat: current.lat!, lng: current.lng! } : null;
  const to = moved ? { lat: changes.lat!, lng: changes.lng! } : null;
  if (from && to) rows.push({ label: fieldLabels.position, now: formatCoords(from), next: formatCoords(to) });

  async function act(approve: boolean) {
    setBusy(true);
    setError(null);
    try {
      await decide({ requestId: r._id as Id<"placeEditRequests">, approve, ...(reason.trim() ? { reason } : {}) });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <li className="pg-item pg-item-col" data-testid="edit-request">
      <div className="pg-item-head">
        <strong>{r.placeName}</strong>
        <span className="muted">
          {r.username} · {formatDate(r.createdAt)}
        </span>
      </div>
      <div className="pg-table-wrap">
        <table className="pg-table">
          <caption className="pg-sr">Modificările propuse pentru {r.placeName}</caption>
          <thead>
            <tr>
              <th scope="col">Câmp</th>
              <th scope="col">Acum</th>
              <th scope="col">Propus</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{row.now}</td>
                <td className="pg-new">{row.next}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {from && to && (
        <p className="pg-position">
          Mutare de <strong>{formatMeters(distanceM(from, to))}</strong>{" "}
          <button className="link-button" onClick={() => nav.onPreviewMove(r.placeId, from, to)}>
            Arată pe hartă
          </button>
        </p>
      )}
      {r.message && <p className="pg-quote">„{r.message}”</p>}
      <div className="pg-field">
        <label htmlFor={`rs-${r._id}`}>Motiv (opțional)</label>
        <input id={`rs-${r._id}`} className="input" maxLength={LIMITS.reason} value={reason} onChange={(e) => setReason(e.target.value)} />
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
