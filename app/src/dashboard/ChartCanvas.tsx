// Parti comune ale graficelor (Dashboard + PlaceStats): canvas Chart.js, culorile seriilor si graficele cu bare
// pe ore / zile (D10), ca sa arate la fel peste tot.
import { useEffect, useMemo, useRef } from "react";
import type { ChartConfiguration } from "chart.js";
import { Chart, FONT, readTheme, tooltip, type Theme } from "./charts";
import { checkInsLabel, type PlaceType } from "./stats";

// Canvas Chart.js: graficul se reconstruieste cand se schimba configuratia si se distruge la demontare.
export function ChartCanvas({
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

/** Bare verticale cu numarul de check-in-uri; `color` = culoarea tipului de loc sau "primary" (toate tipurile). */
export function CountBars({
  labels,
  titles,
  values,
  color,
  height = 240,
  label,
}: {
  labels: string[];
  titles: string[];
  values: number[];
  color: PlaceType | "primary";
  height?: number;
  label: string;
}) {
  const build = useMemo(
    () =>
      (t: Theme): ChartConfiguration<"bar"> => {
        const fill = color === "primary" ? t.primary : t.series[color];
        return {
          type: "bar",
          data: {
            labels,
            datasets: [
              {
                label: "Check-in-uri",
                data: values,
                backgroundColor: fill,
                hoverBackgroundColor: fill,
                borderRadius: 3,
                borderSkipped: "end",
                maxBarThickness: 28,
                categoryPercentage: 0.9,
                barPercentage: 0.85,
              },
            ],
          },
          options: {
            maintainAspectRatio: false,
            animation: { duration: 250 },
            scales: {
              x: {
                grid: { display: false },
                border: { color: t.axis },
                ticks: { color: t.textSecondary, font: { family: FONT, size: 12 }, maxRotation: 0, autoSkipPadding: 6 },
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
                ...tooltip<"bar">(t),
                callbacks: {
                  title: (items) => titles[items[0].dataIndex],
                  label: (item) => ` ${checkInsLabel(item.raw as number)}`,
                },
              },
            },
          },
        };
      },
    [labels, titles, values, color],
  );
  return <ChartCanvas build={build as (t: Theme) => ChartConfiguration} height={height} label={label} />;
}
