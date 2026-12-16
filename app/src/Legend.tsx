import { TypeIcon } from "./icons";
import { placeTypeKeys, placeTypes } from "./placeMeta";

// Legenda simbolurilor de pe harta (colt stanga-jos).
export default function Legend() {
  return (
    <div className="legend pg-legend" role="group" aria-label="Legenda hărții">
      {placeTypeKeys.map((type) => (
        <span key={type} className="legend-item">
          <span className="legend-pin" style={{ background: placeTypes[type].color }}>
            <TypeIcon type={type} size={12} />
          </span>
          {placeTypes[type].label}
        </span>
      ))}
      <span className="legend-item">
        <span className="pg-legend-sign pg-legend-closed" aria-hidden="true">×</span>
        Închis definitiv
      </span>
      <span className="legend-item">
        <span className="pg-legend-sign pg-legend-temp" aria-hidden="true" />
        Închis temporar
      </span>
      <span className="legend-item">
        <span className="pg-legend-sign pg-legend-now" aria-hidden="true">3</span>
        Studenți acum
      </span>
      <span className="legend-item">
        <span className="pg-legend-sign pg-legend-fav" aria-hidden="true">♥</span>
        Favorit
      </span>
    </div>
  );
}
