import type { Row } from "./data";

const NO_LAB = "Unknown";

export function lineOf(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b\d{3,}\b/g, " ")
    .replace(/[a-z]?\d+(\.\d+)*[a-z]?\b/g, (m) => (/^[a-z]\d/.test(m) ? m.charAt(0) : " "))
    .replace(/[-_.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSuperseded(row: Row, rows: Row[]): boolean {
  const released = row.released;
  if (released === null || row.lab === NO_LAB) return false;
  const line = lineOf(row.group);
  return rows.some(
    (other) =>
      other.lab === row.lab &&
      other.released !== null &&
      other.released > released &&
      lineOf(other.group) === line,
  );
}

export const LINES_PER_LAB = 4;

export function currentGeneration(rows: Row[], linesPerLab = LINES_PER_LAB): Row[] {
  const kept = rows.filter((r) => !isSuperseded(r, rows));
  const lastRelease = new Map<string, Map<string, number>>();
  for (const r of kept) {
    if (r.released === null || r.lab === NO_LAB) continue;
    const lines = lastRelease.get(r.lab) ?? new Map<string, number>();
    const line = lineOf(r.group);
    lines.set(line, Math.max(lines.get(line) ?? r.released, r.released));
    lastRelease.set(r.lab, lines);
  }
  const recent = new Map<string, Set<string>>();
  for (const [lab, lines] of lastRelease) {
    const newest = [...lines.entries()].sort((a, b) => b[1] - a[1]).slice(0, linesPerLab);
    recent.set(lab, new Set(newest.map(([line]) => line)));
  }
  return kept.filter(
    (r) =>
      r.released === null || r.lab === NO_LAB || (recent.get(r.lab)?.has(lineOf(r.group)) ?? true),
  );
}
