import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { errorMessage } from "../errors";
import ConfirmDialog from "../pages/ConfirmDialog";
import { formatDate } from "../pages/mapTool";
import { criteria } from "../placeMeta";

type Review = NonNullable<ReturnType<typeof useQuery<typeof api.reviews.forModeration>>>[number];

export default function ModerationTab() {
  const reviews = useQuery(api.reviews.forModeration);
  const remove = useMutation(api.reviews.remove);
  const [target, setTarget] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doRemove() {
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      await remove({ reviewId: target._id as Id<"reviews"> });
      setTarget(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (reviews === undefined) return <p className="muted">Se încarcă...</p>;
  if (reviews.length === 0) return <p className="pg-empty">Nu există recenzii.</p>;
  return (
    <>
      <p className="muted pg-intro">Ultimele {reviews.length} recenzii, cele mai noi primele.</p>
      <ul className="pg-list">
        {reviews.map((r) => (
          <li key={r._id} className="pg-item pg-item-col">
            <div className="pg-item-head">
              <strong>{r.placeName}</strong>
              <span className="muted">
                {r.username} · {formatDate(r.createdAt)}
              </span>
            </div>
            <p className="muted">
              {criteria.map((c) => `${c.label} ${r.ratings[c.key]}`).join(" · ")}
            </p>
            {r.comment ? <p className="pg-quote">{r.comment}</p> : <p className="muted">(fără comentariu)</p>}
            <div className="pg-actions">
              <button className="btn pg-danger-outline" onClick={() => setTarget(r)}>
                Șterge
              </button>
            </div>
          </li>
        ))}
      </ul>
      {target && (
        <ConfirmDialog title="Ștergi recenzia?" confirmLabel="Șterge recenzia" danger busy={busy} error={error} onConfirm={() => void doRemove()} onCancel={() => { setTarget(null); setError(null); }}>
          <p>
            Ștergi recenzia lui <strong>{target.username}</strong> pentru <strong>„{target.placeName}”</strong>? Notele locului se recalculează.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
