import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import type { MapFocus } from "./MapView";
import AuthPanel from "./AuthPanel";
import Legend from "./Legend";
import PlaceDetails from "./PlaceDetails";
import Sidebar, { type LocateState } from "./Sidebar";
import RouteCard, { type RouteState } from "./RouteCard";
import type { RouteMode, RouteResult } from "./routing";
import { hasApiKey } from "./arcgisConfig";
import { Icon } from "./icons";
import { distanceM, formatMeters, isClosed, noFilters, overallScore, type Filters, type LatLng, type Place } from "./placeMeta";
import AdminPlaceActions from "./admin/AdminPlaceActions";
import MapTools from "./pages/MapTools";
import type { MapTool } from "./pages/mapTool";
import "./app.css";
import "./pages/pages.css";

// BUG-14: harta (ArcGIS, partea cea mai grea) si paginile se incarca separat; lista laterala apare imediat
const MapView = lazy(() => import("./MapView"));
const Dashboard = lazy(() => import("./dashboard/Dashboard"));
const FavoritesPage = lazy(() => import("./pages/FavoritesPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const MyPlacesPage = lazy(() => import("./pages/MyPlacesPage"));
const AdminPage = lazy(() => import("./admin/AdminPage"));

type Route = "map" | "dashboard" | "favorites" | "account" | "myplaces" | "admin";
const routeHashes: Record<Route, string> = {
  map: "#/",
  dashboard: "#/statistici",
  favorites: "#/favorite",
  account: "#/cont",
  myplaces: "#/locurile-mele",
  admin: "#/admin",
};
const routeFromHash = (): Route => (Object.keys(routeHashes) as Route[]).find((r) => routeHashes[r] === window.location.hash) ?? "map";

// distanta geodezica ArcGIS, incarcata doar cand stiu unde esti
type DistanceFn = (a: LatLng, b: LatLng) => number;

// mutarea propusa a unui loc, afisata pe harta pentru admin ("Arata pe harta" din cereri)
type Preview = { placeId: Id<"places">; from: LatLng; to: LatLng };

const pageFallback = <p className="muted" style={{ padding: 24 }}>Se încarcă...</p>;

export default function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  // harta ramane montata dupa prima vizita (pastreaza locatia, filtrele, selectia), dar nu se creeaza pana nu e nevoie
  const [mapMounted, setMapMounted] = useState(route === "map");
  if (route === "map" && !mapMounted) setMapMounted(true);

  const [filters, setFilters] = useState<Filters>(noFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [locate, setLocate] = useState<LocateState>({ status: "idle" });
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [distanceFn, setDistanceFn] = useState<DistanceFn | null>(null);
  const [routeTargetId, setRouteTargetId] = useState<string | null>(null); // loc ales cu "Traseu pana aici"
  const [routeMode, setRouteMode] = useState<RouteMode>("walk");
  const [tool, setTool] = useState<MapTool | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  const me = useQuery(api.users.me);
  const isAdmin = me?.role === "admin";
  const allPlaces = useQuery(api.places.list);
  const filtered = useQuery(api.places.filter, toFilterArgs(filters));
  const favoriteIds = useQuery(api.favorites.ids);
  const pendingRequests = useQuery(api.editRequests.pending, isAdmin ? {} : "skip");
  const pendingClaims = useQuery(api.owners.pendingClaims, isAdmin ? {} : "skip");
  const pendingCount = (pendingRequests?.length ?? 0) + (pendingClaims?.length ?? 0);
  const favoriteSet = useMemo(() => new Set<string>(favoriteIds ?? []), [favoriteIds]);

  // cat timp se incarca rezultatul nou, raman pe harta locurile de dinainte (fara "clipire")
  const [places, setPlaces] = useState<Place[]>([]);
  if (filtered !== undefined && filtered !== places) setPlaces(filtered);

  // operatorul ArcGIS de distanta geodezica se incarca o singura data, cand apare prima locatie
  const needDistance = userLocation !== null;
  useEffect(() => {
    if (!needDistance || distanceFn) return;
    let alive = true;
    void Promise.all([
      import("@arcgis/core/geometry/Point"),
      import("@arcgis/core/geometry/operators/geodeticDistanceOperator"),
    ]).then(async ([{ default: Point }, op]) => {
      await op.load();
      const fn: DistanceFn = (a, b) =>
        op.execute(new Point({ longitude: a.lng, latitude: a.lat }), new Point({ longitude: b.lng, latitude: b.lat }), { unit: "kilometers" });
      if (alive) setDistanceFn(() => fn);
    });
    return () => {
      alive = false;
    };
  }, [needDistance, distanceFn]);

  // distanta (km) de la pozitia mea la fiecare loc care trece de filtre
  const distances = useMemo(() => {
    if (!userLocation || !distanceFn) return null;
    return new Map(places.map((p) => [p._id as string, distanceFn(userLocation, p)]));
  }, [places, userLocation, distanceFn]);

  // lista: dupa distanta daca stiu unde esti, altfel dupa rating
  const sorted = useMemo(() => {
    const list = [...places];
    if (distances) return list.sort((a, b) => distances.get(a._id)! - distances.get(b._id)!);
    return list.sort((a, b) => (overallScore(b) ?? -1) - (overallScore(a) ?? -1) || a.name.localeCompare(b.name));
  }, [places, distances]);

  // cel mai apropiat loc: primul care nu e inchis (cele inchise raman in lista si pe harta)
  const nearest = distances ? sorted.find((p) => !isClosed(p)) : undefined;
  const nearestId = nearest?._id ?? null;
  const selected = allPlaces?.find((p) => p._id === selectedId) ?? null;

  // destinatia traseului: locul ales explicit, altfel cel mai apropiat loc potrivit
  const targetId = routeTargetId ?? nearestId;
  const target = allPlaces?.find((p) => p._id === targetId) ?? null;

  // traseul pe strazi (ArcGIS); se recalculeaza cand se schimba pozitia, destinatia sau modul
  const userLat = userLocation?.lat;
  const userLng = userLocation?.lng;
  const targetLat = target?.lat;
  const targetLng = target?.lng;
  const routeKey =
    userLat !== undefined && userLng !== undefined && targetLat !== undefined && targetLng !== undefined
      ? `${userLat},${userLng}|${targetLat},${targetLng}|${routeMode}`
      : null;
  const [routeResult, setRouteResult] = useState<{ key: string; state: RouteState } | null>(null);
  useEffect(() => {
    if (!hasApiKey || routeKey === null || userLat === undefined || userLng === undefined || targetLat === undefined || targetLng === undefined) return;
    const controller = new AbortController();
    // modulul de rutare (ArcGIS REST) se incarca doar cand chiar avem de calculat un traseu
    import("./routing")
      .then(({ solveRoute }) => solveRoute({ lat: userLat, lng: userLng }, { lat: targetLat, lng: targetLng }, routeMode, controller.signal))
      .then((result: RouteResult) => setRouteResult({ key: routeKey, state: { status: "ready", result } }))
      .catch(() => {
        if (!controller.signal.aborted)
          setRouteResult({ key: routeKey, state: { status: "error", message: "Nu am putut calcula traseul. Încearcă din nou." } });
      });
    return () => controller.abort();
  }, [routeKey, userLat, userLng, targetLat, targetLng, routeMode]);

  const routeState: RouteState = !hasApiKey
    ? { status: "off" }
    : routeResult && routeResult.key === routeKey
      ? routeResult.state
      : { status: "loading" };
  const [routeColors, setRouteColors] = useState<Record<RouteMode, string> | null>(null);
  useEffect(() => {
    if (routeState.status === "ready" && !routeColors) void import("./routing").then(({ routeModes }) => setRouteColors({ walk: routeModes.walk.color, drive: routeModes.drive.color }));
  }, [routeState.status, routeColors]);
  const mapRoute = routeState.status === "ready" && routeColors ? { path: routeState.result.path, color: routeColors[routeMode] } : null;

  const goTo = useCallback((r: Route) => {
    window.location.hash = routeHashes[r];
  }, []);

  // "Traseu pana aici" din cardul unui loc; daca nu stiu unde esti, intai aflu locatia
  function routeTo(place: Place) {
    setRouteTargetId(place._id);
    if (!userLocation) locateMe();
  }

  // din lista: centrez si apropii harta; de pe harta: doar centrez, ca locul sa nu ramana sub card
  function selectPlace(place: Place, fromMap = false) {
    setSelectedId(place._id);
    setFocus(nextFocus([place], fromMap));
    setTool(null);
    setPreview(null);
  }

  function selectFromMap(id: string | null) {
    if (tool && !tool.picking) return; // cat timp e deschis un formular, click-urile pe pini nu schimba locul
    const place = sorted.find((p) => p._id === id);
    if (place) selectPlace(place, true);
    else {
      setSelectedId(null);
      setPreview(null);
    }
  }

  function setMyLocation(location: LatLng, source: "gps" | "map") {
    setUserLocation(location);
    setLocate({ status: "located", source });
  }

  // click pe harta: fie pozitia pentru un formular (propunere, mutare, loc nou), fie pozitia mea
  function onMapPick(location: LatLng) {
    if (tool?.picking) setTool({ ...tool, position: location, picking: false });
    else setMyLocation(location, "map");
  }

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setLocate({ status: "error", message: "Browserul nu poate afla locația. Alege un punct pe hartă." });
      return;
    }
    setLocate({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => setMyLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }, "gps"),
      (err) =>
        setLocate({
          status: "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "Nu ai permis accesul la locație. Poți alege un punct pe hartă."
              : "Nu am putut afla locația. Poți alege un punct pe hartă.",
        }),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function clearLocation() {
    setUserLocation(null);
    setLocate({ status: "idle" });
    setRouteTargetId(null);
  }

  // cand aflu o pozitie noua, o incadrez pe harta impreuna cu cel mai apropiat loc
  const [framedFor, setFramedFor] = useState<LatLng | null>(null);
  if (userLocation && distances && framedFor !== userLocation) {
    setFramedFor(userLocation);
    setFocus(nextFocus(nearest ? [userLocation, nearest] : [userLocation]));
  }

  // ---- navigarea de la pagini la harta ----

  // schimba vederea pe harta, selecteaza locul si centreaza harta pe el (Favorite, Admin, Locurile mele)
  function showOnMap(placeId: Id<"places">, extra?: { preview?: Preview }) {
    const place = allPlaces?.find((p) => p._id === placeId);
    if (!place) return;
    if (!places.some((p) => p._id === placeId)) setFilters(noFilters); // locul e ascuns de filtre
    setTool(null);
    setPreview(extra?.preview ?? null);
    setSelectedId(placeId);
    setFocus(extra?.preview ? nextFocus([extra.preview.from, extra.preview.to]) : nextFocus([place]));
    goTo("map");
  }

  // ---- formularele de pe harta (propunere de modificare, editare, mutare, adaugare) ----

  function startTool(kind: MapTool["kind"], placeId: Id<"places"> | null) {
    if (locate.status === "picking") setLocate({ status: "idle" });
    setPreview(null);
    if (placeId) {
      const place = allPlaces?.find((p) => p._id === placeId);
      if (!place) return;
      setSelectedId(placeId);
      setFocus(nextFocus([place], true));
    } else setSelectedId(null);
    setTool({ kind, placeId, position: null, picking: kind === "move" || kind === "create" });
    goTo("map");
  }

  function cancelPicking() {
    if (!tool) return;
    // fara pozitie aleasa nu are rost sa raman deschis formularul de mutare / adaugare
    if (tool.position === null && (tool.kind === "move" || tool.kind === "create")) setTool(null);
    else setTool({ ...tool, picking: false });
  }

  const toolPlace = tool?.placeId ? (allPlaces?.find((p) => p._id === tool.placeId) ?? null) : null;
  if (tool && tool.kind !== "create" && allPlaces && !toolPlace) setTool(null); // locul a disparut (sters)

  // pinul "fantoma": pozitia noua aleasa intr-un formular sau mutarea propusa de un utilizator (previzualizare admin)
  const ghost = useMemo(() => {
    if (tool?.position) {
      const base = toolPlace;
      return { from: base ? { lat: base.lat, lng: base.lng } : null, to: tool.position, type: base?.type ?? "cafe" };
    }
    if (preview) {
      const p = allPlaces?.find((x) => x._id === preview.placeId);
      return { from: preview.from, to: preview.to, type: p?.type ?? "cafe" };
    }
    return null;
  }, [tool?.position, toolPlace, preview, allPlaces]);

  const pickBanner =
    tool?.picking
      ? tool.kind === "move"
        ? "Dă click pe hartă unde vrei să muți locul"
        : tool.kind === "create"
          ? "Dă click pe hartă unde este locul nou"
          : "Dă click pe hartă unde este locul de fapt"
      : null;

  const toolOpen = tool !== null && !tool.picking;
  const showMap = route === "map";
  const navLink = (r: Route, label: string, badge?: number) => (
    <a href={routeHashes[r]} className={route === r ? "on" : ""} aria-current={route === r ? "page" : undefined}>
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="pg-count" aria-label={`${badge} în așteptare`}>
          {badge}
        </span>
      )}
    </a>
  );

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-logo">
            <Icon name="pin" size={20} />
          </span>
          <span className="brand-text">
            <span className="brand-name">StudySpot</span>
            <span className="brand-city">București</span>
          </span>
        </a>
        <nav className="views" aria-label="Pagini">
          {navLink("map", "Hartă")}
          {navLink("dashboard", "Statistici")}
          {me && navLink("favorites", "Favorite")}
          {me && navLink("account", "Contul meu")}
          {me && me.ownsPlaces > 0 && navLink("myplaces", "Locurile mele")}
          {isAdmin && navLink("admin", "Admin", pendingCount)}
        </nav>
        <AuthPanel />
      </header>

      {route !== "map" && (
        <Suspense fallback={pageFallback}>
          {route === "dashboard" && <Dashboard />}
          {route === "favorites" && <FavoritesPage me={me} onShowOnMap={showOnMap} />}
          {route === "account" && <AccountPage me={me} />}
          {route === "myplaces" && <MyPlacesPage me={me} onProposeEdit={(p) => startTool("propose", p._id)} />}
          {route === "admin" && (
            <AdminPage
              me={me}
              nav={{
                onShowOnMap: (id) => showOnMap(id),
                onPreviewMove: (id, from, to) => showOnMap(id, { preview: { placeId: id, from, to } }),
                onEditPlace: (id) => startTool("edit", id),
                onAddPlace: () => startTool("create", null),
              }}
            />
          )}
        </Suspense>
      )}

      {mapMounted && (
        <main className="layout" hidden={!showMap}>
          <h1 className="visually-hidden">Harta locurilor de învățat din București</h1>
          <Sidebar
            filters={filters}
            onFiltersChange={setFilters}
            places={sorted}
            total={allPlaces?.length ?? 0}
            distances={distances}
            nearestId={nearestId}
            selectedId={selectedId}
            onSelectPlace={selectPlace}
            locate={locate}
            onLocate={locateMe}
            onPickOnMap={() => {
              setTool(null);
              setLocate({ status: "picking" });
            }}
            onClearLocation={clearLocation}
            onAddPlace={isAdmin ? () => startTool("create", null) : undefined}
            addPlaceActive={tool?.kind === "create"}
            routeCard={
              userLocation &&
              target && (
                <RouteCard
                  target={target}
                  isNearest={target._id === nearestId}
                  straightKm={distances?.get(target._id)}
                  mode={routeMode}
                  onModeChange={setRouteMode}
                  route={routeState}
                  onSelectTarget={() => selectPlace(target)}
                  onBackToNearest={() => setRouteTargetId(null)}
                />
              )
            }
          />

          <div className="map-area">
            <Suspense fallback={<div className="map pg-map-loading" role="status">Se încarcă harta...</div>}>
              <MapView
                places={sorted}
                selectedId={selectedId}
                targetId={userLocation ? targetId : null}
                route={mapRoute}
                userLocation={userLocation}
                pickMode={locate.status === "picking" || tool?.picking === true}
                focus={focus}
                detailsOpen={(selected !== null && !tool) || toolOpen}
                visible={showMap}
                favoriteIds={favoriteSet}
                ghost={ghost}
                onSelect={selectFromMap}
                onPick={onMapPick}
              />
            </Suspense>
            {locate.status === "picking" && <div className="map-banner">Dă click pe hartă acolo unde ești</div>}
            {pickBanner && (
              <div className="map-banner pg-banner" role="status">
                {pickBanner}
                <button className="pg-banner-btn" onClick={cancelPicking}>
                  Anulează
                </button>
              </div>
            )}
            {preview && !tool && (
              <div className="map-banner pg-banner" role="status">
                Mutare propusă: {formatMeters(distanceM(preview.from, preview.to))}
                <button className="pg-banner-btn" onClick={() => setPreview(null)}>
                  Închide
                </button>
              </div>
            )}
            <Legend />
            {tool && (
              <MapTools
                tool={tool}
                place={toolPlace}
                onPositionChange={(position) => setTool({ ...tool, position })}
                onPick={() => setTool({ ...tool, picking: true })}
                onClose={() => setTool(null)}
                onCreated={(id) => {
                  if (tool.position) setFocus(nextFocus([tool.position], true));
                  setSelectedId(id);
                  setTool(null);
                }}
              />
            )}
            {selected && !tool && (
              <PlaceDetails
                place={selected}
                distanceKm={distances?.get(selected._id)}
                isNearest={selected._id === nearestId}
                isRouteTarget={userLocation !== null && selected._id === targetId}
                canRoute={hasApiKey}
                onRoute={() => routeTo(selected)}
                onClose={() => {
                  setSelectedId(null);
                  setPreview(null);
                }}
                onProposeEdit={me ? () => startTool("propose", selected._id) : undefined}
                onOpenMyPlaces={me && selected.ownerId === me._id ? () => goTo("myplaces") : undefined}
                adminActions={
                  isAdmin ? (
                    <AdminPlaceActions
                      place={selected}
                      onEdit={() => startTool("edit", selected._id)}
                      onMove={() => startTool("move", selected._id)}
                      onDeleted={() => setSelectedId(null)}
                    />
                  ) : undefined
                }
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}

// o cerere noua de mutare a hartii; key-ul diferit face ca MapView sa reactioneze chiar si la aceleasi puncte
function nextFocus(points: LatLng[], keepZoom = false) {
  return (previous: MapFocus | null): MapFocus => ({ key: (previous?.key ?? 0) + 1, points, keepZoom });
}

// trimit la server doar ce e setat: tipul (daca nu e "Toate"), criteriile cu minim > 0 si includeUnrated
function toFilterArgs(filters: Filters) {
  const minRatings = Object.fromEntries(Object.entries(filters.minRatings).filter(([, v]) => v > 0));
  return {
    ...(filters.type !== "all" ? { type: filters.type } : {}),
    ...(Object.keys(minRatings).length > 0 ? { minRatings } : {}),
    ...(filters.includeUnrated ? { includeUnrated: true } : {}),
  };
}
