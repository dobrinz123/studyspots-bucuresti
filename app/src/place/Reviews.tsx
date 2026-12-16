import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { criteria, type Criterion, type Place } from "../placeMeta";
import { errorMessage } from "../errors";
import { Icon } from "../icons";
import ConfirmButton from "./ConfirmButton";
import StarInput from "./StarInput";
import { formatDate } from "./format";

const MAX_COMMENT = 2000;
const MAX_REPLY = 1000;

type Ratings = Record<Criterion, number>;
type Me = { _id: string; role: string } | null | undefined;

export default function Reviews({ place, me }: { place: Place; me: Me }) {
  const reviews = useQuery(api.reviews.byPlace, { placeId: place._id });
  const mine = useQuery(api.reviews.mine, { placeId: place._id });
  const remove = useMutation(api.reviews.remove);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isAdmin = me?.role === "admin";
  const canReply = me != null && (isAdmin || place.ownerId === me._id);

  async function removeReview(id: Id<"reviews">) {
    setError(null);
    try {
      await remove({ reviewId: id });
      setNotice("Recenzia a fost ștearsă.");
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function editMine() {
    const form = document.getElementById("review-form");
    form?.scrollIntoView({ block: "center" });
    form?.querySelector<HTMLInputElement>("input[type=radio]")?.focus();
  }

  return (
    <section className="details-section" aria-labelledby="reviews-title">
      <h3 id="reviews-title">Recenzii</h3>

      {me ? (
        mine === undefined ? null : (
          <ReviewForm key={mine ? "mine" : "nou"} placeId={place._id} mine={mine} onNotice={setNotice} />
        )
      ) : (
        <p className="muted">Intră în cont ca să scrii o recenzie.</p>
      )}

      <div aria-live="polite">{notice && <p className="success">{notice}</p>}</div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      {reviews === undefined ? (
        <p className="muted">Se încarcă recenziile...</p>
      ) : reviews.length === 0 ? (
        <p className="muted">Încă nu sunt recenzii.</p>
      ) : (
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r._id} className="review">
              <div className="review-head">
                <strong>{r.username}</strong>
                {r.mine && <span className="tag tag-soft">Recenzia ta</span>}
                {r.verifiedVisit && (
                  <span className="tag tag-verified">
                    <Icon name="pin" size={11} /> Vizită confirmată
                  </span>
                )}
                <time className="muted review-date" dateTime={new Date(r.createdAt).toISOString()}>
                  {formatDate(r.createdAt)}
                </time>
              </div>
              <ul className="review-scores" aria-label="Notele acordate">
                {criteria.map((c) => (
                  <li key={c.key} title={c.hint}>
                    {c.label} <strong>{r.ratings[c.key]}</strong>
                  </li>
                ))}
              </ul>
              {r.comment && <p className="review-comment">{r.comment}</p>}
              {r.ownerReply && (
                <div className="owner-reply">
                  <strong>Răspunsul proprietarului</strong>
                  {r.ownerReplyAt && <span className="muted"> · {formatDate(r.ownerReplyAt)}</span>}
                  <p>{r.ownerReply}</p>
                </div>
              )}
              <div className="review-actions">
                {r.mine && (
                  <button type="button" className="link-button" onClick={editMine}>
                    Editează
                  </button>
                )}
                {(r.mine || isAdmin) && (
                  <ConfirmButton
                    label={r.mine ? "Șterge" : "Șterge (moderare)"}
                    question="Ștergi recenzia?"
                    onConfirm={() => removeReview(r._id)}
                  />
                )}
              </div>
              {canReply && <ReplyEditor reviewId={r._id} current={r.ownerReply} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewForm({
  placeId,
  mine,
  onNotice,
}: {
  placeId: Id<"places">;
  mine: { _id: Id<"reviews">; ratings: Ratings; comment: string } | null;
  onNotice: (text: string | null) => void;
}) {
  const add = useMutation(api.reviews.add);
  const remove = useMutation(api.reviews.remove);
  const [ratings, setRatings] = useState<Record<Criterion, number>>(
    mine ? { ...mine.ratings } : { crowdedness: 0, outlets: 0, quietness: 0, wifi: 0, safety: 0 },
  );
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = criteria.every((c) => ratings[c.key] > 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!complete) {
      setError("Alege o notă de la 1 la 5 pentru fiecare criteriu.");
      return;
    }
    setBusy(true);
    setError(null);
    onNotice(null);
    try {
      await add({ placeId, ratings, comment });
      onNotice(mine ? "Recenzia a fost actualizată." : "Mulțumim pentru recenzie!");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function removeMine() {
    if (!mine) return;
    setError(null);
    try {
      await remove({ reviewId: mine._id });
      onNotice("Recenzia a fost ștearsă.");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form id="review-form" className="review-form" onSubmit={(e) => void submit(e)}>
      <h4>{mine ? "Recenzia ta" : "Scrie o recenzie"}</h4>
      {criteria.map((c) => (
        <StarInput
          key={c.key}
          name={`rating-${c.key}`}
          label={c.label}
          hint={c.hint}
          value={ratings[c.key]}
          onChange={(value) => setRatings((r) => ({ ...r, [c.key]: value }))}
        />
      ))}
      <label className="field">
        <span>Comentariu (opțional)</span>
        <textarea
          className="input textarea"
          rows={3}
          value={comment}
          maxLength={MAX_COMMENT}
          onChange={(e) => setComment(e.target.value)}
          aria-describedby="comment-count"
        />
        <span id="comment-count" className="muted counter">
          {comment.length}/{MAX_COMMENT}
        </span>
      </label>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Se trimite..." : mine ? "Actualizează" : "Trimite"}
        </button>
        {mine && <ConfirmButton label="Șterge recenzia mea" question="Ștergi recenzia ta?" onConfirm={removeMine} />}
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
    </form>
  );
}

function ReplyEditor({ reviewId, current }: { reviewId: Id<"reviews">; current: string | null }) {
  const reply = useMutation(api.reviews.reply);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(current ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(value: string) {
    setBusy(true);
    setError(null);
    try {
      await reply({ reviewId, text: value });
      setOpen(false);
      if (value === "") setText("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="review-actions">
        <button
          type="button"
          className="link-button"
          onClick={() => {
            setText(current ?? "");
            setOpen(true);
          }}
        >
          {current ? "Editează răspunsul" : "Răspunde"}
        </button>
        {current && (
          <ConfirmButton label="Șterge răspunsul" question="Ștergi răspunsul?" onConfirm={() => save("")} />
        )}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
      </div>
    );
  }
  return (
    <form
      className="reply-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save(text);
      }}
    >
      <label className="field">
        <span>Răspunsul tău ca proprietar</span>
        <textarea
          className="input textarea"
          rows={3}
          value={text}
          maxLength={MAX_REPLY}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <span className="muted counter">
          {text.length}/{MAX_REPLY}
        </span>
      </label>
      <div className="form-actions">
        <button type="submit" className="btn btn-primary btn-small" disabled={busy}>
          Salvează răspunsul
        </button>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setOpen(false)}>
          Anulează
        </button>
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
    </form>
  );
}
