import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { errorMessage } from "../errors";
import { ExtraIcon } from "./extraIcons";

// Inimioara de favorit din antetul panoului (F10).
export default function FavoriteButton({ placeId, name }: { placeId: Id<"places">; name: string }) {
  const ids = useQuery(api.favorites.ids);
  const toggle = useMutation(api.favorites.toggle);
  const [error, setError] = useState<string | null>(null);
  const favorite = ids?.includes(placeId) ?? false;

  async function click() {
    setError(null);
    try {
      await toggle({ placeId });
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <>
      <button
        type="button"
        className={`icon-button favorite-button${favorite ? " on" : ""}`}
        onClick={() => void click()}
        aria-pressed={favorite}
        aria-label={favorite ? `Scoate ${name} din favorite` : `Adaugă ${name} la favorite`}
        title={favorite ? "Scoate din favorite" : "Adaugă la favorite"}
        disabled={ids === undefined}
      >
        <ExtraIcon name="heart" size={18} filled={favorite} />
      </button>
      {error && (
        <span className="visually-hidden" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
