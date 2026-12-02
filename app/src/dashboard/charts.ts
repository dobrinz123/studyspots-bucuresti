// Chart.js: inregistrarea componentelor folosite, tema (citita din variabilele CSS din dashboard.css)
// si doua pluginuri mici: etichete la capatul barelor si linia verticala (crosshair) pe graficul in timp.
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartType,
  type Plugin,
  type TooltipOptions,
} from "chart.js";
import type { PlaceType } from "./stats";

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
);

export type Theme = {
  surface: string;
  textPrimary: string;
  textSecondary: string;
  grid: string;
  axis: string;
  muted: string;
  series: Record<PlaceType, string>;
};

export function readTheme(el: Element): Theme {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    surface: v("--surface-1"),
    textPrimary: v("--text-primary"),
    textSecondary: v("--text-secondary"),
    grid: v("--grid"),
    axis: v("--axis"),
    muted: v("--muted"),
    series: { library: v("--series-library"), cafe: v("--series-cafe"), coworking: v("--series-coworking") },
  };
}

export const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Tooltip: valoarea in fata (bold), seria dupa; chei de tip linie, nu patratele. */
export function tooltip<T extends ChartType>(t: Theme): Partial<TooltipOptions<T>> {
  return {
    backgroundColor: t.surface,
    borderColor: t.axis,
    borderWidth: 1,
    titleColor: t.textSecondary,
    titleFont: { family: FONT, size: 12, weight: "normal" },
    bodyColor: t.textPrimary,
    bodyFont: { family: FONT, size: 13, weight: "bold" },
    padding: 10,
    cornerRadius: 6,
    usePointStyle: true,
    boxWidth: 14,
    boxHeight: 2,
    caretSize: 0,
  } as Partial<TooltipOptions<T>>;
}

/** Valoarea scrisa la capatul fiecarei bare (grafice cu bare orizontale). */
export function tipLabels(datasets: number[], format: (v: number) => string, color: string): Plugin<"bar"> {
  return {
    id: "tipLabels",
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      ctx.save();
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = color;
      ctx.textBaseline = "middle";
      for (const i of datasets) {
        const meta = chart.getDatasetMeta(i);
        if (meta.hidden) continue;
        meta.data.forEach((bar, j) => {
          const value = chart.data.datasets[i].data[j];
          if (typeof value !== "number") return;
          ctx.fillText(format(value), bar.x + 6, bar.y);
        });
      }
      ctx.restore();
    },
  };
}

/** Linie verticala subtire la pozitia activa a tooltip-ului (gaseste X-ul, nu linia). */
export function crosshair(color: string): Plugin<"line"> {
  return {
    id: "crosshair",
    afterDatasetsDraw(chart) {
      const active = chart.tooltip?.getActiveElements() ?? [];
      if (!active.length) return;
      const x = active[0].element.x;
      const { top, bottom } = chart.chartArea;
      const ctx = chart.ctx;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.restore();
    },
  };
}

/** Eticheta directa la capatul fiecarei linii: numele seriei si ultima valoare.
 *  Etichetele prea apropiate pe verticala sunt impinse in jos, ca sa nu se suprapuna. */
export function endLabels(color: string): Plugin<"line"> {
  return {
    id: "endLabels",
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      const items: { y: number; x: number; text: string }[] = [];
      chart.data.datasets.forEach((ds, i) => {
        const meta = chart.getDatasetMeta(i);
        const last = meta.data[meta.data.length - 1];
        const value = ds.data[meta.data.length - 1];
        if (meta.hidden || !last || typeof value !== "number") return;
        items.push({ x: last.x, y: last.y, text: `${ds.label ?? ""} ${value}` });
      });
      items.sort((a, b) => a.y - b.y);
      for (let k = 1; k < items.length; k++) items[k].y = Math.max(items[k].y, items[k - 1].y + 15);
      ctx.save();
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = color;
      ctx.textBaseline = "middle";
      for (const it of items) ctx.fillText(it.text, it.x + 8, it.y);
      ctx.restore();
    },
  };
}

export { Chart };
