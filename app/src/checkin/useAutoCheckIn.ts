import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { errorMessage } from "../errors";
import {
  decideAutoCheckIn,
  initialAutoState,
  noteActiveChange,
  type AutoActive,
  type AutoPosition,
  type AutoState,
} from "./autoCheckIn";

const TICK_MS = 15_000; // reevaluez periodic, chiar daca pozitia nu se schimba

// Check-in automat: urmareste pozitia (doar in browser) si cheama checkIn / checkOut dupa regulile din autoCheckIn.ts.
// Intoarce ultima eroare (geolocatie refuzata sau eroare de server), pentru meniul contului.
export function useAutoCheckIn(enabled: boolean): string | null {
  const places = useQuery(api.places.list, enabled ? {} : "skip");
  const mine = useQuery(api.checkins.mine, enabled ? {} : "skip");
  const checkIn = useMutation(api.checkins.checkIn);
  const checkOut = useMutation(api.checkins.checkOut);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const state = useRef<AutoState>(initialAutoState);
  const position = useRef<AutoPosition | null>(null);
  const busy = useRef(false);
  const autoOutPending = useRef(false);
  const lastActive = useRef<AutoActive>(null);
  const places_ = useRef(places);
  const active = useRef<AutoActive>(null);
  const evaluate = useRef<() => void>(() => {});

  const activeDoc = mine?.active ?? null;
  const activeValue: AutoActive = activeDoc
    ? { placeId: activeDoc.placeId, createdAt: activeDoc.createdAt, expiresAt: activeDoc.expiresAt }
    : null;
  const activeKey = activeDoc ? `${activeDoc._id}` : "";

  useEffect(() => {
    places_.current = places;
    active.current = activeValue;
    // schimbarea check-in-ului activ: un check-out manual opreste reluarea automata la acel loc
    if (mine !== undefined) {
      const prev = lastActive.current;
      state.current = noteActiveChange(state.current, prev, activeValue, autoOutPending.current, Date.now());
      if (activeValue === null) autoOutPending.current = false;
      lastActive.current = activeValue;
    }
    // activeKey identifica check-in-ul activ; activeValue se reface la fiecare render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, mine, activeKey]);

  useEffect(() => {
    evaluate.current = () => {
    const pos = position.current;
    const list = places_.current;
    if (!pos || !list || mine === undefined || busy.current) return;
    const { action, nextState } = decideAutoCheckIn(state.current, pos, list, active.current, Date.now());
    state.current = nextState;
    if (action.type === "none") return;
    busy.current = true;
    const run =
      action.type === "checkIn"
        ? checkIn({ placeId: action.placeId as Id<"places">, lat: pos.lat, lng: pos.lng, auto: true })
        : ((autoOutPending.current = true), checkOut({}));
    run
      .then(() => setActionError(null))
      .catch((e) => {
        autoOutPending.current = false;
        setActionError(errorMessage(e));
      })
      .finally(() => {
        busy.current = false;
      });
    };
  });

  useEffect(() => {
    if (!enabled) return;
    if (!("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        position.current = { lat: p.coords.latitude, lng: p.coords.longitude };
        setGeoError(null);
        evaluate.current();
      },
      (err) =>
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Browserul a refuzat accesul la locație, deci check-in-ul automat nu poate funcționa."
            : "Nu am putut afla locația pentru check-in-ul automat.",
        ),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 },
    );
    const tick = window.setInterval(() => evaluate.current(), TICK_MS);
    const resetState = state;
    return () => {
      navigator.geolocation.clearWatch(id);
      window.clearInterval(tick);
      position.current = null;
      resetState.current = initialAutoState;
    };
  }, [enabled]);

  useEffect(() => {
    evaluate.current();
  }, [places, mine]);

  if (!enabled) return null;
  if (!("geolocation" in navigator)) return "Browserul nu poate afla locația, deci check-in-ul automat nu merge.";
  return geoError ?? actionError;
}
