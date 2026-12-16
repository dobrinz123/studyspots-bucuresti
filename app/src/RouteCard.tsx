import { useState } from "react";
import { Icon } from "./icons";
import { formatDistance, placeTypes, type Place } from "./placeMeta";
import { formatDuration, routeModes, type RouteMode, type RouteResult } from "./routing";

export type RouteState =
  | { status: "off" } // fara cheie ArcGIS: nu se pot calcula trasee
  | { status: "loading" }
  | { status: "ready"; result: RouteResult }
  | { status: "error"; message: string };

type Props = {
  target: Place;
  isNearest: boolean; // destinatia e cel mai apropiat loc potrivit (nu unul ales de utilizator)
  straightKm?: number;
  mode: RouteMode;
  onModeChange: (mode: RouteMode) => void;
  route: RouteState;
  onSelectTarget: () => void;
  onBackToNearest: () => void;
};

// Cardul cu traseul pana la loc: destinatia, pe jos / masina, durata, distanta, pasii.
export default function RouteCard({ target, isNearest, straightKm, mode, onModeChange, route, onSelectTarget, onBackToNearest }: Props) {
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div className="route-card">
      <button className="route-target" onClick={onSelectTarget}>
        <span className="nearest-label">{isNearest ? "Cel mai apropiat loc potrivit" : "Traseu către"}</span>
        <span className="nearest-name">{target.name}</span>
        <span className="nearest-meta">
          {placeTypes[target.type].label}
          {straightKm !== undefined && ` · ${formatDistance(straightKm)} în linie dreaptă`}
        </span>
      </button>

      {route.status !== "off" && (
        <div className="mode-switch" role="radiogroup" aria-label="Cum ajungi">
          {(Object.keys(routeModes) as RouteMode[]).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              className={mode === m ? "on" : ""}
              onClick={() => onModeChange(m)}
            >
              <Icon name={m} size={16} /> {routeModes[m].label}
            </button>
          ))}
        </div>
      )}

      {route.status === "loading" && (
        <p className="route-status">
          <span className="spinner" /> Calculez traseul...
        </p>
      )}
      {route.status === "error" && <p className="error">{route.message}</p>}
      {route.status === "ready" && (
        <>
          <div className="route-summary">
            <span className="route-time">{formatDuration(route.result.minutes)}</span>
            <span className="route-km">{formatDistance(route.result.km)}</span>
          </div>
          <button className="link-button steps-toggle" onClick={() => setShowSteps((s) => !s)} aria-expanded={showSteps}>
            <Icon name="chevron" size={14} className={showSteps ? "rotated" : ""} />
            {showSteps ? "Ascunde indicațiile" : `Indicații pas cu pas (${route.result.steps.length})`}
          </button>
          {showSteps && (
            <ol className="route-steps">
              {route.result.steps.map((step, i) => (
                <li key={i}>
                  <span>{step.text}</span>
                  {step.km > 0 && <span className="muted">{formatDistance(step.km)}</span>}
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      {!isNearest && (
        <button className="link-button" onClick={onBackToNearest}>
          Înapoi la cel mai apropiat loc
        </button>
      )}
    </div>
  );
}
