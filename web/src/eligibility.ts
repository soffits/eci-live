import type { Row } from "./data";

export function gapsOf(
  row: Pick<Row, "benchmarks" | "missing_areas">,
  minBenchmarks: number,
  allRound: boolean,
): string[] {
  const gaps: string[] = [];
  if (row.benchmarks < minBenchmarks) {
    gaps.push(`${row.benchmarks} of the ${minBenchmarks} benchmarks needed`);
  }
  if (allRound && row.missing_areas && row.missing_areas.length > 0) {
    gaps.push(`no ${row.missing_areas.join(", ").toLowerCase()} benchmark`);
  }
  return gaps;
}

export const MIN_PROVISIONAL_BENCHMARKS = 3;

export function showsByDefault(row: Pick<Row, "gaps" | "benchmarks">): boolean {
  return !isProvisional(row) || row.benchmarks >= MIN_PROVISIONAL_BENCHMARKS;
}

export function isProvisional(row: Pick<Row, "gaps">): boolean {
  return row.gaps.length > 0;
}

export function provisionalReason(row: Pick<Row, "gaps">): string {
  return `Provisional: ${row.gaps.join("; ")}. Its score is a rough estimate from the benchmarks it has, and it isn't ranked.`;
}
