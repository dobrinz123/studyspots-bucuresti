import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Gate, PageShell, type Me } from "../pages/PageShell";
import type { LatLng } from "../placeMeta";
import ClaimsTab from "./ClaimsTab";
import EditRequestsTab from "./EditRequestsTab";
import ModerationTab from "./ModerationTab";
import PlacesTab from "./PlacesTab";

export type AdminNav = {
  onShowOnMap: (placeId: Id<"places">) => void;
  onPreviewMove: (placeId: Id<"places">, from: LatLng, to: LatLng) => void;
  onEditPlace: (placeId: Id<"places">) => void;
  onAddPlace: () => void;
};

type Tab = "requests" | "claims" | "reviews" | "places";

export default function AdminPage({ me, nav }: { me: Me | null | undefined; nav: AdminNav }) {
  return (
    <Gate me={me} need="admin" title="Administrare">
      {() => <Admin nav={nav} />}
    </Gate>
  );
}

function Admin({ nav }: { nav: AdminNav }) {
  const [tab, setTab] = useState<Tab>("requests");
  const requests = useQuery(api.editRequests.pending);
  const claims = useQuery(api.owners.pendingClaims);

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "requests", label: "Cereri de modificare", count: requests?.length },
    { id: "claims", label: "Revendicări", count: claims?.length },
    { id: "reviews", label: "Recenzii" },
    { id: "places", label: "Locuri" },
  ];

  function onKeyDown(e: React.KeyboardEvent) {
    const i = tabs.findIndex((t) => t.id === tab);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null) return;
    const target = tabs[(next + tabs.length) % tabs.length];
    setTab(target.id);
    document.getElementById(`ad-tab-${target.id}`)?.focus();
  }

  return (
    <PageShell title="Administrare" wide>
      <div className="pg-tabs" role="tablist" aria-label="Secțiunile administrării" onKeyDown={onKeyDown}>
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`ad-tab-${t.id}`}
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`ad-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={tab === t.id ? "on" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && <span className="pg-count" aria-label={`${t.count} în așteptare`}>{t.count}</span>}
          </button>
        ))}
      </div>
      <div id={`ad-panel-${tab}`} role="tabpanel" aria-labelledby={`ad-tab-${tab}`}>
        {tab === "requests" && <EditRequestsTab nav={nav} />}
        {tab === "claims" && <ClaimsTab />}
        {tab === "reviews" && <ModerationTab />}
        {tab === "places" && <PlacesTab nav={nav} />}
      </div>
    </PageShell>
  );
}
