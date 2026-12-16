// Chart.js: inregistrarea componentelor folosite, tema (citita din variabilele CSS din dashboard.css)
// si doua pluginuri mici: etichete la capatul barelor si linia verticala (crosshair) pe graficul in timp.
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartType,
  type Plugin,
  type TooltipOptions,
} from "chart.js";
import type { CSSProperties } from "react";
import { placeTypeKeys, placeTypes } from "../placeMeta";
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
);

export type Theme = {
  surface: string;
  textPrimary: string;
  textSecondary: string;
  grid: string;
  axis: string;
  muted: string;
  primary: string;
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
    primary: v("--primary"),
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

const END_LABEL_GAP = 15; // distanta minima pe verticala intre doua etichete de capat (font de 12 px)
const END_LABEL_OFFSET = 8; // spatiul dintre capatul liniei si text

function endLabelText(chart: Chart<"line">, i: number): string | null {
  const ds = chart.data.datasets[i];
  const value = ds.data[ds.data.length - 1];
  if (!chart.isDatasetVisible(i) || typeof value !== "number") return null;
  return `${ds.label ?? ""} ${value}`;
}

/** Eticheta directa la capatul fiecarei linii: numele seriei si ultima valoare.
 *  Spatiul din dreapta se calculeaza din latimea textului masurat (nu o valoare fixa), iar etichetele prea
 *  apropiate (de ex. toate la 0) sunt desfacute pe verticala si tinute in interiorul graficului: se imping
 *  in jos, iar ce depaseste marginea de jos se muta in sus. */
export function endLabels(color: string): Plugin<"line"> {
  return {
    id: "endLabels",
    beforeLayout(chart) {
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = `12px ${FONT}`;
      let widest = 0;
      chart.data.datasets.forEach((_, i) => {
        const text = endLabelText(chart, i);
        if (text) widest = Math.max(widest, ctx.measureText(text).width);
      });
      ctx.restore();
      const layout = (chart.options.layout ??= {});
      const padding = typeof layout.padding === "object" && layout.padding ? layout.padding : {};
      layout.padding = { ...padding, right: Math.ceil(widest) + END_LABEL_OFFSET + 4 };
    },
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      const { top, bottom } = chart.chartArea;
      const items: { y: number; x: number; text: string }[] = [];
      chart.data.datasets.forEach((_, i) => {
        const text = endLabelText(chart, i);
        const meta = chart.getDatasetMeta(i);
        const last = meta.data[meta.data.length - 1];
        if (text && last) items.push({ x: last.x, y: last.y, text });
      });
      items.sort((a, b) => a.y - b.y);
      const minY = top + 6;
      const maxY = bottom - 3;
      for (let k = 0; k < items.length; k++) {
        items[k].y = Math.max(items[k].y, minY, k > 0 ? items[k - 1].y + END_LABEL_GAP : minY);
      }
      for (let k = items.length - 1; k >= 0; k--) {
        items[k].y = Math.min(items[k].y, k < items.length - 1 ? items[k + 1].y - END_LABEL_GAP : maxY);
      }
      ctx.save();
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = color;
      ctx.textBaseline = "middle";
      for (const it of items) ctx.fillText(it.text, it.x + END_LABEL_OFFSET, it.y);
      ctx.restore();
    },
  };
}

export { Chart };

// Culorile seriilor = culorile tipurilor de loc de pe harta (placeMeta.ts); graficele le citesc din variabilele CSS.
export const SERIES_COLORS = Object.fromEntries(
  placeTypeKeys.map((t) => [`--series-${t}`, placeTypes[t].color]),
) as CSSProperties;

const pad2 = (n: number) => String(n).padStart(2, "0");
/** "17:00–17:59" pentru ora 17 (axa si tooltip-ul graficelor pe ore). */
export const hourRange = (h: number) => `${pad2(h)}:00–${pad2(h)}:59`;
