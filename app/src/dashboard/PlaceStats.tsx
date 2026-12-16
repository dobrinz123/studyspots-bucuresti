// Statisticile unui loc pentru proprietar / admin (D10). Schelet: implementarea completa vine cu D10.
import type { Id } from "../../convex/_generated/dataModel";

export default function PlaceStats({ placeId }: { placeId: Id<"places"> }) {
  return (
    <p className="muted" data-place={placeId}>
      Statisticile locului vor apărea aici.
    </p>
  );
}
