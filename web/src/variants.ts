import type { Row } from "./data";

export function preferred(a: Row, b: Row): number {
  return (
    Number(a.pro) - Number(b.pro) ||
    b.effort_rank - a.effort_rank ||
    b.benchmarks - a.benchmarks ||
    (b.released ?? 0) - (a.released ?? 0) ||
    a.name.localeCompare(b.name)
  );
}

export interface Defaults {
  rows: Row[];
  skipped: Map<string, Row[]>;
}

export function defaultVariants(rows: Row[], orProvisional = false): Defaults {
  const groups = new Map<string, Row[]>();
  for (const r of rows) groups.set(r.group, [...(groups.get(r.group) ?? []), r]);
  const chosen = new Set<Row>();
  const skipped = new Map<string, Row[]>();
  for (const members of groups.values()) {
    const ranked = members.filter((r) => r.rank !== null).sort(preferred)[0];
    const pick = ranked ?? (orProvisional ? [...members].sort(preferred)[0] : undefined);
    if (!pick) continue;
    chosen.add(pick);
    if (!ranked) continue;
    const passed = members
      .filter((r) => r.rank === null && r.pro === pick.pro && r.effort_rank > pick.effort_rank)
      .sort(preferred);
    if (passed.length > 0) skipped.set(pick.name, passed);
  }
  return { rows: rows.filter((r) => chosen.has(r)), skipped };
}

export function siblings(row: Row, rows: Row[]): Row[] {
  return rows.filter((r) => r.group === row.group && r.name !== row.name).sort(preferred);
}
