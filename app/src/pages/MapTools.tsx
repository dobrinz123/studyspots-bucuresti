import type { Id } from "../../convex/_generated/dataModel";
import { Icon } from "../icons";
import MovePlace from "../admin/MovePlace";
import PlaceEditForm from "../admin/PlaceEditForm";
import type { LatLng, Place } from "../placeMeta";
import EditRequestForm from "./EditRequestForm";
import type { MapTool } from "./mapTool";

type Props = {
  tool: MapTool;
  place: Place | null;
  onPositionChange: (position: LatLng | null) => void;
  onPick: () => void; // porneste selectia pe harta
  onClose: () => void;
  onCreated: (placeId: Id<"places">) => void;
};

const titles = {
  propose: "Propune o modificare",
  edit: "Editează locul",
  move: "Mută locul pe hartă",
  create: "Adaugă un loc",
} as const;

// Panoul care inlocuieste cardul locului cat timp e deschis un formular. Cat timp se alege o pozitie pe harta
// panoul se ascunde (dar ramane montat, ca sa nu se piarda ce ai scris).
export default function MapTools({ tool, place, onPositionChange, onPick, onClose, onCreated }: Props) {
  const body =
    tool.kind === "propose" && place ? (
      <EditRequestForm place={place} position={tool.position} onPickPosition={onPick} onClearPosition={() => onPositionChange(null)} onDone={onClose} onCancel={onClose} />
    ) : tool.kind === "edit" && place ? (
      <PlaceEditForm place={place} position={tool.position} onPickPosition={onPick} onClearPosition={() => onPositionChange(null)} onDone={onClose} onCancel={onClose} />
    ) : tool.kind === "move" && place ? (
      <MovePlace place={place} position={tool.position} onPickAgain={onPick} onDone={onClose} onCancel={onClose} />
    ) : tool.kind === "create" ? (
      <PlaceEditForm place={null} position={tool.position} onPickPosition={onPick} onClearPosition={() => onPositionChange(null)} onDone={onCreated} onCancel={onClose} />
    ) : null;
  if (!body) return null;

  return (
    <section className={`details pg-tool ${tool.picking ? "pg-tool-hidden" : ""}`} aria-label={titles[tool.kind]}>
      <header className="details-header pg-tool-header">
        <div className="details-heading">
          <span className="details-type">{place?.name ?? "Loc nou"}</span>
          <h2>{titles[tool.kind]}</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Închide formularul">
          <Icon name="close" size={18} />
        </button>
      </header>
      <div className="details-body">{body}</div>
    </section>
  );
}
