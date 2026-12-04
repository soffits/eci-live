import type { BenchmarkResult, FitTerm } from "./data";

export const THIN_EVIDENCE_BENCHMARKS = 5;

export function logistic(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function predictedScore(eci: number, term: Pick<FitTerm, "edi" | "slope">): number {
  return logistic(term.slope * (eci - term.edi));
}

export interface FitPoint {
  benchmark: string;
  x: number;
  actual: number;
  predicted: number;
  pull: number;
}

export function fitPoints(
  eci: number,
  fit: Pick<FitTerm, "benchmark" | "edi" | "slope" | "actual">[],
): FitPoint[] {
  return fit.map((t) => {
    const predicted = predictedScore(eci, t);
    return {
      benchmark: t.benchmark,
      x: t.slope * (eci - t.edi),
      actual: t.actual,
      predicted,
      pull: t.actual - predicted,
    };
  });
}

export function curve(from: number, to: number, steps = 60): { x: number; y: number }[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / steps;
    return { x, y: logistic(x) };
  });
}

export function isThin(benchmarksInFit: number): boolean {
  return benchmarksInFit <= THIN_EVIDENCE_BENCHMARKS;
}

export function splitResults(results: BenchmarkResult[]): {
  used: BenchmarkResult[];
  unused: { reason: string; results: BenchmarkResult[] }[];
} {
  const byName = (a: BenchmarkResult, b: BenchmarkResult) =>
    a.benchmark.localeCompare(b.benchmark) || b.score - a.score;
  const groups = new Map<string, BenchmarkResult[]>();
  for (const r of results) {
    if (r.used) continue;
    const reason = r.reason ?? "Not in the fit's input.";
    groups.set(reason, [...(groups.get(reason) ?? []), r]);
  }
  return {
    used: results.filter((r) => r.used).sort(byName),
    unused: [...groups]
      .map(([reason, rs]) => ({ reason, results: rs.sort(byName) }))
      .sort((a, b) => b.results.length - a.results.length),
  };
}

export function formatFlop(flop: number): string {
  const exponent = Math.floor(Math.log10(flop));
  const mantissa = flop / 10 ** exponent;
  const superscript = String(exponent).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)] ?? d);
  return `${mantissa.toFixed(1)} × 10${superscript} FLOP`;
}

export function pullPoints(actual: number, predicted: number): number {
  return Math.round(actual * 100) - Math.round(predicted * 100);
}

const GROUP_TITLES: Record<string, string> = {
  "This benchmark isn't part of the index.": "Benchmarks outside the index",
  "Another result of this variant scored higher here; the score keeps the best one.":
    "Lower repeat results (each benchmark's best counts)",
  "Another result of this variant has the same score; it is counted once.":
    "Repeat results with the same score (counted once)",
  "Not in the fit's input.": "Not in the fit's input",
  "No model the index fits has this benchmark, so it has no difficulty or slope yet.":
    "Benchmarks without fitted parameters yet",
  "This variant has its own result here; results at an unrecorded thinking setting only fill benchmarks it has none for.":
    "Unrecorded-thinking results where this variant has its own",
};

export function groupTitle(reason: string): string {
  return GROUP_TITLES[reason] ?? reason.replace(/\.$/, "");
}

export function formatScore(value: number, scale: number): string {
  const digits = scale <= 1 ? 3 : scale < 100 ? 1 : 0;
  return value.toLocaleString("en", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
