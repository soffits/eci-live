import type { Row } from "./data";

export function withPicked(
  top: Row[],
  all: Row[],
  picked: string[],
): { rows: Row[]; added: Set<string> } {
  const shown = new Set(top.map((r) => r.name));
  const wanted = new Set(picked);
  const extra = all.filter((r) => wanted.has(r.name) && !shown.has(r.name));
  return {
    rows: [...top, ...extra].sort((a, b) => b.eci - a.eci),
    added: new Set(extra.map((r) => r.name)),
  };
}
