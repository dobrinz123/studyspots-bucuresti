// D5 – Dashboard cu statistici (element distinctiv). Datele vin din query-ul `stats:dashboard` (B10);
// daca BD nu are inca recenzii, se pot afisa datele demonstrative (locurile D3 + recenziile fictive D6).
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQuery } from "convex/react";
import type { ChartConfiguration } from "chart.js";
import { api } from "../../convex/_generated/api";
import { Chart, FONT, crosshair, endLabels, readTheme, tipLabels, tooltip, type Theme } from "./charts";
import { loadDemoStats } from "./demoData";
import { placeTypeKeys, placeTypes } from "../placeMeta";
import {
  CRITERIA,
  METRIC_HINT,
  METRIC_LABEL,
  PLACE_TYPES,
  TYPE_LABEL,
  TYPE_LABEL_PLURAL,
  groupAverage,
  metricOf,
  nextWeek,
  prevWeek,
  weekStart,
  type DashboardStats,
  type Metric,
  type PlaceStats,
  type PlaceType,
} from "./stats";
import "./dashboard.css";

const METRICS: Metric[] = ["overall", ...CRITERIA];
const TOP_N = 10;
const MAX_WEEKS = 16;
const NOW_REFRESH_MS = 5 * 60_000;

type Source = "live" | "demo";

// Culorile seriilor = culorile tipurilor de loc de pe harta (placeMeta.ts); graficele le citesc din variabilele CSS.
const SERIES_COLORS = Object.fromEntries(placeTypeKeys.map((t) => [`--series-${t}`, placeTypes[t].color])) as CSSProperties;

// "Acum" vine din browser, nu din server (query-urile Convex sunt cache-uite); se reimprospateaza din cand in cand,
// ca fereastra graficului pe saptamani sa treaca singura la saptamana urmatoare.
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), NOW_REFRESH_MS);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Dashboard() {
  const live = useQuery(api.stats.dashboard);
  const [source, setSource] = useState<Source>("live");
  const [demo, setDemo] = useState<{ stats: DashboardStats; asOf: number } | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const now = useNow();

  useEffect(() => {
    if (source !== "demo" || demo) return;
    let cancelled = false;
    loadDemoStats().then(
      (d) => {
        if (cancelled) return;
        setDemo(d);
        setDemoError(null);
      },
      (e: Error) => {
        if (!cancelled) setDemoError(e.message);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [source, demo, attempt]);

  // o eroare veche nu mai ramane pe ecran: se sterge la fiecare incercare noua
  function chooseSource(next: Source) {
    if (next === "demo") setDemoError(null);
    setSource(next);
  }
  function retryDemo() {
    setDemoError(null);
    setAttempt((a) => a + 1);
  }

  const stats: DashboardStats | null | undefined = source === "live" ? live : demo?.stats;
  const liveEmpty = live !== undefined && live.places.length === 0;
  // sfarsitul ferestrei din graficul pe saptamani: ceasul browserului (live) sau ultima recenzie fictiva (demo)
  const asOf = source === "live" ? now : (demo?.asOf ?? now);

  return (
    <div className="dashboard viz-root" style={SERIES_COLORS}>
      <div className="dash-inner">
        <header className="dash-head">
          <div>
            <h1>Statistici</h1>
            <p className="muted">
              Cum arată locurile de învățat din București, după recenziile studenților. Toate notele sunt pe scala 1–5,
              unde 5 este cel mai bine.
            </p>
          </div>
          <div className="segmented" role="radiogroup" aria-label="Sursa datelor">
            <button
              role="radio"
              aria-checked={source === "live"}
              className={source === "live" ? "on" : ""}
              onClick={() => chooseSource("live")}
            >
              Date reale
            </button>
            <button
              role="radio"
              aria-checked={source === "demo"}
              className={source === "demo" ? "on" : ""}
              onClick={() => chooseSource("demo")}
            >
              Date demonstrative
            </button>
          </div>
        </header>

        {source === "demo" && (
          <p className="dash-note">
            Date demonstrative: locurile reale din OpenStreetMap și <strong>recenzii fictive</strong> generate de
            <code> scripts/generate-test-data.mjs</code>. Nu sunt păreri reale.
          </p>
        )}

        {source === "live" && live?.truncated && (
          <p className="dash-warn" role="alert">
            Atenție: baza de date are mai multe locuri sau recenzii decât se pot citi într-o singură cerere, deci
            statisticile de mai jos sunt parțiale.
          </p>
        )}

        {source === "live" && liveEmpty ? (
          <div className="dash-empty">
            <h2>Încă nu există recenzii</h2>
            <p>Statisticile apar după primele recenzii. Până atunci poți vedea dashboard-ul pe datele demonstrative.</p>
            <button className="btn btn-primary" onClick={() => chooseSource("demo")}>
              Arată datele demonstrative
            </button>
          </div>
        ) : demoError && source === "demo" ? (
          <div className="dash-empty">
            <h2>Datele demonstrative nu s-au putut încărca</h2>
            <p className="error">{demoError}</p>
            <button className="btn btn-primary" onClick={retryDemo}>
              Încearcă din nou
            </button>
          </div>
        ) : !stats ? (
          <p className="dash-loading">
            <span className="spinner" /> Se încarcă statisticile...
          </p>
        ) : (
          <DashboardBody stats={stats} asOf={asOf} ongoing={source === "live"} />
        )}
      </div>
    </div>
  );
}

function DashboardBody({ stats, asOf, ongoing }: { stats: DashboardStats; asOf: number; ongoing: boolean }) {
  const [type, setType] = useState<PlaceType | "all">("all");
  const [metric, setMetric] = useState<Metric>("overall");
  const [minReviews, setMinReviews] = useState(3);

  const inType = useMemo(() => stats.places.filter((p) => type === "all" || p.type === type), [stats, type]);
  const total = groupAverage(inType);
  const placeCount = type === "all" ? PLACE_TYPES.reduce((a, t) => a + stats.placeCount[t], 0) : stats.placeCount[type];
  const reviewers = stats.reviewers[type];

  const top = useMemo(
    () =>
      inType
        .filter((p) => p.reviewCount >= minReviews)
        .sort((a, b) => metricOf(b, metric) - metricOf(a, metric) || b.reviewCount - a.reviewCount)
        .slice(0, TOP_N),
    [inType, metric, minReviews],
  );

  return (
    <>
      {/* Filtrele: un singur rand, deasupra graficelor. Tipul si criteriul se aplica peste tot; "Minim recenzii"
          doar clasamentului Top 10 (mediile pe grupuri si graficele pe saptamani folosesc toate recenziile). */}
      <div className="dash-filters">
        <div className="chips" role="radiogroup" aria-label="Tipul locului">
          {(["all", ...PLACE_TYPES] as const).map((t) => (
            <button
              key={t}
              role="radio"
              aria-checked={type === t}
              className={`chip ${type === t ? "chip-active" : ""}`}
              onClick={() => setType(t)}
            >
              {t !== "all" && <span className="key-dot" style={{ background: `var(--series-${t})` }} />}
              {t === "all" ? "Toate" : TYPE_LABEL_PLURAL[t]}
            </button>
          ))}
        </div>
        <label className="dash-select">
          Criteriu
          <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
            {METRICS.map((m) => (
              <option key={m} value={m}>
                {METRIC_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
        <label className="dash-select">
          Minim recenzii (Top {TOP_N})
          <select value={minReviews} onChange={(e) => setMinReviews(Number(e.target.value))}>
            {[1, 3, 5, 8].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="tiles">
        <Tile label="Locuri pe hartă" value={String(placeCount)} sub={`${inType.length} cu recenzii`} />
        <Tile
          label="Recenzii"
          value={String(total?.reviews ?? 0)}
          sub={type === "all" ? "toate tipurile" : TYPE_LABEL_PLURAL[type]}
        />
        <Tile label="Studenți care au scris recenzii" value={String(reviewers)} />
        <Tile
          label={`Media: ${METRIC_LABEL[metric]}`}
          value={total ? (metric === "overall" ? total.overall : total.avg[metric]).toFixed(2) : "–"}
          sub={METRIC_HINT[metric]}
        />
      </section>

      <div className="dash-grid">
        <section className="panel panel-wide">
          <PanelHead
            title={`Top ${TOP_N} locuri: ${METRIC_LABEL[metric]}`}
            sub={`${METRIC_HINT[metric]} · doar locurile cu cel puțin ${minReviews} ${minReviews === 1 ? "recenzie" : "recenzii"}`}
          />
          {top.length === 0 ? (
            <p className="muted panel-empty">Niciun loc nu are destule recenzii. Scade „Minim recenzii”.</p>
          ) : (
            <>
              <TypeLegend types={type === "all" ? [...new Set(top.map((p) => p.type))] : [type]} />
              <TopChart places={top} metric={metric} />
              <details className="table-view">
                <summary>Vezi ca tabel</summary>
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Loc</th>
                      <th>Tip</th>
                      <th className="num">{METRIC_LABEL[metric]}</th>
                      <th className="num">Recenzii</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top.map((p, i) => (
                      <tr key={p.id}>
                        <td>{i + 1}</td>
                        <td>{p.name}</td>
                        <td>{TYPE_LABEL[p.type]}</td>
                        <td className="num">{metricOf(p, metric).toFixed(2)}</td>
                        <td className="num">{p.reviewCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
        </section>

        <section className="panel">
          <PanelHead
            title="Media pe criteriu, pe tip de loc"
            sub={`${metric === "overall" ? "toate criteriile" : METRIC_LABEL[metric]} · ${
              type === "all" ? "media tuturor recenziilor, pe tip" : TYPE_LABEL_PLURAL[type]
            }`}
          />
          <TypeLegend types={type === "all" ? [...PLACE_TYPES] : [type]} />
          <TypeAveragesChart stats={stats} type={type} metric={metric} />
        </section>

        <section className="panel">
          <PanelHead
            title="Recenzii pe săptămână"
            sub={`${type === "all" ? "pe tip de loc" : TYPE_LABEL_PLURAL[type]} · săptămâni de luni, ora Bucureștiului · ${
              ongoing ? "ultima săptămână e în curs" : `date până la ${formatDay(asOf)}`
            }`}
          />
          <TypeLegend types={type === "all" ? [...PLACE_TYPES] : [type]} />
          <WeeklyChart stats={stats} type={type} asOfWeek={weekStart(asOf)} ongoing={ongoing} />
        </section>

        <section className="panel panel-wide">
          <ComparePanel places={inType.length ? inType : stats.places} all={stats.places} />
        </section>
      </div>

      <p className="muted dash-foot">
        {ongoing
          ? "Datele reale se actualizează automat."
          : `Date demonstrative, până la ${formatDay(asOf)} (fereastra rămâne fixă pe intervalul datelor).`}{" "}
        Scorul general = media celor 5 criterii; mediile pe grupuri sunt ponderate cu numărul de recenzii.
      </p>
    </>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <span className="tile-value">{value}</span>
      {sub && <span className="tile-sub">{sub}</span>}
    </div>
  );
}

function PanelHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="panel-head">
      <h2>{title}</h2>
      {sub && <p className="muted">{sub}</p>}
    </div>
  );
}

function TypeLegend({ types }: { types: PlaceType[] }) {
  return (
    <ul className="legend-row">
      {types.map((t) => (
        <li key={t}>
          <span className="key-dot" style={{ background: `var(--series-${t})` }} />
          {TYPE_LABEL_PLURAL[t]}
        </li>
      ))}
    </ul>
  );
}

// Canvas Chart.js: graficul se reconstruieste cand se schimba configuratia si se distruge la demontare.
function ChartCanvas({
  build,
  height,
  label,
}: {
  build: (t: Theme) => ChartConfiguration;
  height: number;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // astept fontul paginii (Inter): altfel Chart.js masoara etichetele cu alt font si le taie
    const canvas = ref.current!;
    let chart: Chart | null = null;
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) chart = new Chart(canvas, build(readTheme(canvas)));
    });
    return () => {
      cancelled = true;
      chart?.destroy();
    };
  }, [build]);
  return (
    <div className="chart-box" style={{ height }}>
      <canvas ref={ref} role="img" aria-label={label} />
    </div>
  );
}

const dayFormat = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Bucharest" });
const formatDay = (t: number) => dayFormat.format(t);

const short = (s: string, n = 30) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

function baseScales(t: Theme, max?: number) {
  return {
    x: {
      min: 0,
      max,
      grid: { color: t.grid, drawTicks: false },
      border: { display: false },
      ticks: { color: t.textSecondary, font: { family: FONT, size: 12 }, padding: 6, stepSize: 1 },
    },
    y: {
      grid: { display: false },
      border: { color: t.axis },
      ticks: { color: t.textPrimary, font: { family: FONT, size: 12 } },
    },
  };
}

function TopChart({ places, metric }: { places: PlaceStats[]; metric: Metric }) {
  const build = useMemo(
    () =>
      (t: Theme): ChartConfiguration<"bar"> => ({
        type: "bar",
        data: {
          labels: places.map((p) => p.name),
          datasets: [
            {
              label: METRIC_LABEL[metric],
              data: places.map((p) => metricOf(p, metric)),
              backgroundColor: places.map((p) => t.series[p.type]),
              hoverBackgroundColor: places.map((p) => t.series[p.type]),
              borderRadius: 4,
              borderSkipped: "start",
              maxBarThickness: 20,
              categoryPercentage: 0.8,
              barPercentage: 0.9,
            },
          ],
        },
        options: {
          indexAxis: "y",
          maintainAspectRatio: false,
          animation: { duration: 250 },
          layout: { padding: { right: 40, left: 8 } },
          scales: {
            ...baseScales(t, 5),
            y: {
              ...baseScales(t).y,
              // numele lungi se scurteaza mai mult pe ecrane inguste (axa Y are cel mult ~1/3 din latime)
              ticks: {
                ...baseScales(t).y.ticks,
                callback(value) {
                  return short(this.getLabelForValue(Number(value)), this.chart.width < 520 ? 18 : 30);
                },
              },
            },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              ...tooltip<"bar">(t),
              callbacks: {
                title: (items) => places[items[0].dataIndex].name,
                label: (item) => {
                  const p = places[item.dataIndex];
                  return ` ${(item.raw as number).toFixed(2)} · ${TYPE_LABEL[p.type]} · ${p.reviewCount} recenzii`;
                },
              },
            },
          },
        },
        plugins: [tipLabels([0], (v) => v.toFixed(2), t.textSecondary)],
      }),
    [places, metric],
  );
  return (
    <ChartCanvas
      build={build as (t: Theme) => ChartConfiguration}
      height={Math.max(140, places.length * 30 + 40)}
      label={`Top locuri după ${METRIC_LABEL[metric]}`}
    />
  );
}

function TypeAveragesChart({ stats, type, metric }: { stats: DashboardStats; type: PlaceType | "all"; metric: Metric }) {
  // aceleasi filtre ca pe restul paginii: un singur tip (daca e ales) si un singur criteriu (daca e ales; "General" le arata pe toate)
  const build = useMemo(() => {
    const types: PlaceType[] = type === "all" ? [...PLACE_TYPES] : [type];
    const metrics = metric === "overall" ? METRICS : [metric];
    const groups = types.map((pt) => ({
      type: pt,
      avg: groupAverage(stats.places.filter((p) => p.type === pt)),
    }));
    return (t: Theme): ChartConfiguration<"bar"> => ({
      type: "bar",
      data: {
        labels: metrics.map((m) => METRIC_LABEL[m]),
        datasets: groups.map(({ type: pt, avg }) => ({
          label: TYPE_LABEL_PLURAL[pt],
          data: metrics.map((m) => (avg ? (m === "overall" ? avg.overall : avg.avg[m]) : 0)),
          backgroundColor: t.series[pt],
          hoverBackgroundColor: t.series[pt],
          borderRadius: 4,
          borderSkipped: "start",
          maxBarThickness: 12,
          categoryPercentage: 0.78,
          barPercentage: 0.88,
        })),
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        animation: { duration: 250 },
        layout: { padding: { right: 36, left: 8 } },
        scales: baseScales(t, 5),
        interaction: { mode: "index", axis: "y", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltip<"bar">(t),
            callbacks: { label: (item) => ` ${(item.raw as number).toFixed(2)}  ${item.dataset.label}` },
          },
        },
      },
      plugins: [tipLabels(groups.map((_, i) => i), (v) => (v ? v.toFixed(1) : ""), t.textSecondary)],
    });
  }, [stats, type, metric]);
  const rows = metric === "overall" ? METRICS.length : 1;
  const series = type === "all" ? PLACE_TYPES.length : 1;
  return (
    <ChartCanvas
      build={build as (t: Theme) => ChartConfiguration}
      height={Math.max(150, rows * (series * 14 + 18) + 44)}
      label="Media pe criteriu pentru fiecare tip de loc"
    />
  );
}

function WeeklyChart({
  stats,
  type,
  asOfWeek,
  ongoing,
}: {
  stats: DashboardStats;
  type: PlaceType | "all";
  asOfWeek: number;
  ongoing: boolean;
}) {
  const build = useMemo(() => {
    const types: PlaceType[] = type === "all" ? [...PLACE_TYPES] : [type];
    // saptamanile fara recenzii lipsesc din date: le completez cu 0, ca linia sa nu sara peste ele
    // fereastra se termina in saptamana lui "acum" (sau a ultimei recenzii, daca e mai noua); saptamanile se
    // numara cu nextWeek/prevWeek, nu cu 7 x 24 h, fiindca la schimbarea orei o saptamana are 167 sau 169 de ore
    const last = Math.max(asOfWeek, ...stats.weekly.map((w) => w.weekStart));
    let limit = last; // cea mai veche saptamana afisata: cel mult MAX_WEEKS in total
    for (let k = 1; k < MAX_WEEKS; k++) limit = prevWeek(limit);
    const first = Math.max(Math.min(last, ...stats.weekly.map((w) => w.weekStart)), limit);
    const weeks: number[] = [];
    for (let w = first; w <= last; w = nextWeek(w)) weeks.push(w);
    const count = (type: PlaceType, w: number) =>
      stats.weekly.find((x) => x.type === type && x.weekStart === w)?.count ?? 0;
    const fmt = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "Europe/Bucharest" });

    return (t: Theme): ChartConfiguration<"line"> => ({
      type: "line",
      data: {
        labels: weeks.map((w) => fmt.format(w)),
        datasets: types.map((pt) => ({
          label: TYPE_LABEL_PLURAL[pt],
          data: weeks.map((w) => count(pt, w)),
          borderColor: t.series[pt],
          backgroundColor: t.series[pt],
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 5,
          pointHoverBorderWidth: 2,
          pointHoverBorderColor: t.surface,
          tension: 0.25,
        })),
      },
      options: {
        maintainAspectRatio: false,
        animation: { duration: 250 },
        layout: { padding: { right: 84 } },
        interaction: { mode: "index", intersect: false },
        scales: {
          x: {
            grid: { display: false },
            border: { color: t.axis },
            ticks: { color: t.textSecondary, font: { family: FONT, size: 12 }, maxRotation: 0, autoSkipPadding: 12 },
          },
          y: {
            beginAtZero: true,
            grid: { color: t.grid, drawTicks: false },
            border: { display: false },
            ticks: { color: t.textSecondary, font: { family: FONT, size: 12 }, precision: 0, padding: 6 },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltip<"line">(t),
            callbacks: {
              title: (items) =>
                `Săptămâna din ${items[0].label}${ongoing && items[0].dataIndex === weeks.length - 1 ? " (în curs)" : ""}`,
              label: (item) => ` ${item.raw as number}  ${item.dataset.label}`,
            },
          },
        },
      },
      plugins: [crosshair(t.axis), endLabels(t.textSecondary)],
    });
  }, [stats, type, asOfWeek, ongoing]);
  return (
    <ChartCanvas
      build={build as (t: Theme) => ChartConfiguration}
      height={300}
      label="Numărul de recenzii pe săptămână"
    />
  );
}

function ComparePanel({ places, all }: { places: PlaceStats[]; all: PlaceStats[] }) {
  const sorted = useMemo(() => [...places].sort((a, b) => a.name.localeCompare(b.name, "ro")), [places]);
  const best = useMemo(() => [...places].sort((a, b) => b.reviewCount - a.reviewCount)[0], [places]);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const place = places.find((p) => p.id === chosenId) ?? best;

  const build = useMemo(() => {
    if (!place) return null;
    const typeAvg = groupAverage(all.filter((p) => p.type === place.type));
    return (t: Theme): ChartConfiguration<"bar"> => ({
      type: "bar",
      data: {
        labels: METRICS.map((m) => METRIC_LABEL[m]),
        datasets: [
          {
            label: short(place.name, 40),
            data: METRICS.map((m) => metricOf(place, m)),
            backgroundColor: t.series[place.type],
            hoverBackgroundColor: t.series[place.type],
            borderRadius: 4,
            borderSkipped: "start",
            maxBarThickness: 14,
            categoryPercentage: 0.7,
            barPercentage: 0.9,
          },
          {
            label: `Media: ${TYPE_LABEL_PLURAL[place.type]}`,
            data: METRICS.map((m) => (typeAvg ? (m === "overall" ? typeAvg.overall : typeAvg.avg[m]) : 0)),
            backgroundColor: t.muted,
            hoverBackgroundColor: t.muted,
            borderRadius: 4,
            borderSkipped: "start",
            maxBarThickness: 14,
            categoryPercentage: 0.7,
            barPercentage: 0.9,
          },
        ],
      },
      options: {
        indexAxis: "y",
        maintainAspectRatio: false,
        animation: { duration: 250 },
        layout: { padding: { right: 36, left: 8 } },
        scales: baseScales(t, 5),
        interaction: { mode: "index", axis: "y", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...tooltip<"bar">(t),
            callbacks: { label: (item) => ` ${(item.raw as number).toFixed(2)}  ${item.dataset.label}` },
          },
        },
      },
      plugins: [tipLabels([0, 1], (v) => v.toFixed(1), t.textSecondary)],
    });
  }, [place, all]);

  return (
    <>
      <div className="panel-head panel-head-row">
        <div>
          <h2>Compară un loc cu media tipului său</h2>
          <p className="muted">
            {place ? `${TYPE_LABEL[place.type]} · ${place.reviewCount} recenzii` : "Niciun loc cu recenzii."}
          </p>
        </div>
        {place && (
          <label className="dash-select">
            Loc
            <select value={place.id} onChange={(e) => setChosenId(e.target.value)}>
              {PLACE_TYPES.map((type) => {
                const group = sorted.filter((p) => p.type === type);
                return group.length === 0 ? null : (
                  <optgroup key={type} label={TYPE_LABEL_PLURAL[type]}>
                    {group.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.reviewCount})
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </label>
        )}
      </div>
      {place && build && (
        <>
          <ul className="legend-row">
            <li>
              <span className="key-dot" style={{ background: `var(--series-${place.type})` }} />
              {place.name}
            </li>
            <li>
              <span className="key-dot" style={{ background: "var(--muted)" }} />
              Media: {TYPE_LABEL_PLURAL[place.type]}
            </li>
          </ul>
          <ChartCanvas
            build={build as (t: Theme) => ChartConfiguration}
            height={300}
            label={`Notele locului ${place.name} comparate cu media`}
          />
        </>
      )}
    </>
  );
}
