import { placeTypeKeys, placeTypes, distanceM, formatMeters, type LatLng, type PlaceType } from "../placeMeta";
import type { PlaceFieldValues } from "./placeFieldValues";
import { Icon } from "../icons";
import { LIMITS, formatCoords } from "./mapTool";

type Props = { idPrefix: string; values: PlaceFieldValues; onChange: (values: PlaceFieldValues) => void };

// Campurile de baza ale unui loc (comune cererii de modificare, editarii de admin si adaugarii).
export function PlaceFields({ idPrefix, values, onChange }: Props) {
  const set = <K extends keyof PlaceFieldValues>(key: K, value: PlaceFieldValues[K]) => onChange({ ...values, [key]: value });
  return (
    <>
      <div className="pg-field">
        <label htmlFor={`${idPrefix}-name`}>Nume</label>
        <input id={`${idPrefix}-name`} className="input" value={values.name} maxLength={LIMITS.name} required onChange={(e) => set("name", e.target.value)} />
      </div>
      <div className="pg-field">
        <label htmlFor={`${idPrefix}-type`}>Tip</label>
        <select id={`${idPrefix}-type`} className="input" value={values.type} onChange={(e) => set("type", e.target.value as PlaceType)}>
          {placeTypeKeys.map((t) => (
            <option key={t} value={t}>
              {placeTypes[t].label}
            </option>
          ))}
        </select>
      </div>
      <div className="pg-field">
        <label htmlFor={`${idPrefix}-address`}>Adresă</label>
        <input id={`${idPrefix}-address`} className="input" value={values.address} maxLength={LIMITS.address} onChange={(e) => set("address", e.target.value)} />
      </div>
      <div className="pg-field">
        <label htmlFor={`${idPrefix}-description`}>Descriere</label>
        <textarea id={`${idPrefix}-description`} className="input pg-textarea" rows={3} value={values.description} maxLength={LIMITS.description} onChange={(e) => set("description", e.target.value)} />
      </div>
      <div className="pg-field">
        <label htmlFor={`${idPrefix}-hours`}>Program</label>
        <input id={`${idPrefix}-hours`} className="input" value={values.openingHours} maxLength={LIMITS.openingHours} placeholder="de ex. Luni-Vineri 09:00-21:00" onChange={(e) => set("openingHours", e.target.value)} />
      </div>
      <div className="pg-field">
        <label htmlFor={`${idPrefix}-website`}>Site</label>
        <input id={`${idPrefix}-website`} className="input" type="url" value={values.website} maxLength={LIMITS.website} placeholder="https://..." onChange={(e) => set("website", e.target.value)} />
      </div>
    </>
  );
}

type PositionProps = {
  current: LatLng | null; // pozitia actuala a locului (null la un loc nou)
  next: LatLng | null; // pozitia aleasa pe harta
  onPick: () => void;
  onClear: () => void;
  label?: string;
};

// Alegerea pozitiei pe harta: butonul porneste modul de selectie, apoi arata coordonatele si distanta mutarii.
export function PositionField({ current, next, onPick, onClear, label = "Poziția pe hartă" }: PositionProps) {
  return (
    <div className="pg-field">
      <span className="pg-label">{label}</span>
      {current && <p className="muted">Acum: {formatCoords(current)}</p>}
      {next ? (
        <p className="pg-position" role="status">
          <Icon name="pin" size={15} /> Poziție nouă: {formatCoords(next)}
          {current && <strong> · mutare de {formatMeters(distanceM(current, next))}</strong>}
        </p>
      ) : (
        !current && <p className="muted">Nu ai ales încă poziția.</p>
      )}
      <div className="pg-row">
        <button type="button" className="btn btn-ghost" onClick={onPick}>
          <Icon name="locate" size={16} /> {next ? "Alege din nou pe hartă" : current ? "Alege poziția nouă pe hartă" : "Alege poziția pe hartă"}
        </button>
        {next && current && (
          <button type="button" className="link-button" onClick={onClear}>
            Renunță la mutare
          </button>
        )}
      </div>
    </div>
  );
}
