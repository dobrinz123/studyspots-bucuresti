// Statisticile unui loc pentru proprietar / admin (D10), folosite in „Locurile mele”: indicatori, nota pe saptamani
// si check-in-urile pe ore / zile. Datele vin din `stats:place`; alte persoane primesc o eroare de permisiune.
import { Component, useMemo, type ReactNode } from "react";
import { useQuery } from "convex/react";
import type { ChartConfiguration } from "chart.js";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { errorMessage } from "../errors";
import { FONT, SERIES_COLORS, crosshair, hourRange, tooltip, type Theme } from "./charts";
import { ChartCanvas, CountBars } from "./ChartCanvas";
import { TYPE_LABEL, WEEKDAY_LABEL, checkInsLabel, reviewsLabel } from "./stats";
import "./dashboard.css";

// useQuery arunca eroarea serverului la randare: o prindem aici, ca sa aratam un mesaj in loc de o pagina goala.
class StatsBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error !== null) {
      return (
        <p className="error" role="alert">
          {errorMessage(this.state.error, "Nu am putut încărca statisticile locului.")}
        </p>
      );
    }
    return this.props.children;
  }
}

export default function PlaceStats({ placeId }: { placeId: Id<"places"> }) {
  return (
    <StatsBoundary key={placeId}>
      <PlaceStatsBody placeId={placeId} />
    </StatsBoundary>
  );
}

const HOUR_LABELS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
const HOUR_TITLES = Array.from({ length: 24 }, (_, h) => hourRange(h));
const WEEKDAY_SHORT = WEEKDAY_LABEL.map((d) => d.slice(0, 3));
const weekFormat = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "Europe/Bucharest" });

function PlaceStatsBody({ placeId }: { placeId: Id<"places"> }) {
  const stats = useQuery(api.stats.place, { placeId });
  if (stats === undefined) {
    return (
      <p className="dash-loading" aria-live="polite">
        <span className="spinner" /> Se încarcă statisticile...
      </p>
    );
  }
  const { place, overall, typeAverage, checkIns } = stats;
  const diff = overall !== null && typeAverage ? overall - typeAverage.overall : null;
  const diffText =
    diff === null
      ? undefined
      : Math.abs(diff) < 0.005
        ? `ca media (${typeAverage!.overall.toFixed(2)})`
        : `${diff > 0 ? "+" : "−"}${Math.abs(diff).toFixed(2)} față de media (${typeAverage!.overall.toFixed(2)})`;

  return (
    <div className="viz-root place-stats" style={SERIES_COLORS}>
      <section className="tiles tiles-4">
        <Tile label="Recenzii" value={String(place.reviewCount)} sub="scrise de studenți" />
        <Tile
          label="Nota generală"
          value={overall === null ? "–" : overall.toFixed(2)}
          sub={diffText ?? `media celor 5 criterii · ${TYPE_LABEL[place.type].toLowerCase()}`}
        />
        <Tile label="Check-in-uri" value={String(checkIns.total)} sub="în total, cu cele încheiate" />
        <Tile
          label="Acum"
          value={String(checkIns.now)}
          sub={checkIns.now === 1 ? "student la loc" : "studenți la loc"}
        />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Nota generală pe săptămâni</h3>
          <p className="muted">media recenziilor din fiecare săptămână (luni, ora Bucureștiului)</p>
        </div>
        {stats.weeklyAvg.length === 0 ? (
          <p className="muted panel-empty">Încă nu există recenzii.</p>
        ) : (
          <>
            <WeeklyAvgChart weeks={stats.weeklyAvg} counts={stats.weeklyReviews} />
            <details className="table-view">
              <summary>Vezi ca tabel</summary>
              <table>
                <thead>
                  <tr>
                    <th>Săptămâna din</th>
                    <th className="num">Nota</th>
                    <th className="num">Recenzii</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.weeklyAvg.map((w, i) => (
                    <tr key={w.weekStart}>
                      <td>{weekFormat.format(w.weekStart)}</td>
                      <td className="num">{w.overall.toFixed(2)}</td>
                      <td className="num">{stats.weeklyReviews[i]?.count ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Check-in-uri pe ore</h3>
          <p className="muted">după ora sosirii, ora Bucureștiului · {checkInsLabel(checkIns.total)}</p>
        </div>
        {checkIns.total === 0 ? (
          <p className="muted panel-empty">Încă nu există check-in-uri la acest loc.</p>
        ) : (
          <>
            <CountBars
              labels={HOUR_LABELS}
              titles={HOUR_TITLES}
              values={checkIns.byHour}
              color={place.type}
              height={220}
              label={`Check-in-uri pe ora din zi la ${place.name}`}
            />
            <details className="table-view">
              <summary>Vezi ca tabel</summary>
              <table>
                <thead>
                  <tr>
                    <th>Ora</th>
                    <th className="num">Check-in-uri</th>
                  </tr>
                </thead>
                <tbody>
                  {checkIns.byHour.map((n, h) => (
                    <tr key={h}>
                      <td>{hourRange(h)}</td>
                      <td className="num">{n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </section>

      {checkIns.total > 0 && (
        <section className="panel">
          <div className="panel-head">
            <h3>Check-in-uri pe zilele săptămânii</h3>
          </div>
          <CountBars
            labels={WEEKDAY_SHORT}
            titles={WEEKDAY_LABEL}
            values={checkIns.byWeekday}
            color={place.type}
            height={200}
            label={`Check-in-uri pe zilele săptămânii la ${place.name}`}
          />
        </section>
      )}
    </div>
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

function WeeklyAvgChart({
  weeks,
  counts,
}: {
  weeks: { weekStart: number; overall: number }[];
  counts: { weekStart: number; count: number }[];
}) {
  const build = useMemo(
    () =>
      (t: Theme): ChartConfiguration<"line"> => ({
        type: "line",
        data: {
          labels: weeks.map((w) => weekFormat.format(w.weekStart)),
          datasets: [
            {
              label: "Nota generală",
              data: weeks.map((w) => Math.round(w.overall * 100) / 100),
              borderColor: t.primary,
              backgroundColor: t.primary,
              borderWidth: 2,
              pointRadius: weeks.length > 12 ? 0 : 3,
              pointHoverRadius: 5,
              pointHoverBorderWidth: 2,
              pointHoverBorderColor: t.surface,
              tension: 0.25,
            },
          ],
        },
        options: {
          maintainAspectRatio: false,
          animation: { duration: 250 },
          interaction: { mode: "index", intersect: false },
          scales: {
            x: {
              grid: { display: false },
              border: { color: t.axis },
              ticks: { color: t.textSecondary, font: { family: FONT, size: 12 }, maxRotation: 0, autoSkipPadding: 12 },
            },
            y: {
              min: 1,
              max: 5,
              grid: { color: t.grid, drawTicks: false },
              border: { display: false },
              ticks: { color: t.textSecondary, font: { family: FONT, size: 12 }, stepSize: 1, padding: 6 },
            },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              ...tooltip<"line">(t),
              callbacks: {
                title: (items) => `Săptămâna din ${items[0].label}`,
                label: (item) =>
                  ` ${(item.raw as number).toFixed(2)} · ${reviewsLabel(counts[item.dataIndex]?.count ?? 0)}`,
              },
            },
          },
        },
        plugins: [crosshair(t.axis)],
      }),
    [weeks, counts],
  );
  return (
    <ChartCanvas
      build={build as (t: Theme) => ChartConfiguration}
      height={220}
      label="Nota generală medie a locului, pe săptămâni"
    />
  );
}
