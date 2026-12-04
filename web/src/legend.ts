export interface LegendEntry {
  label: string;
  color: string;
  labs: string[];
  other: boolean;
}

export function legendEntries(
  labs: string[],
  colorOf: (lab: string) => string,
  hasOwnColor: (lab: string) => boolean,
): LegendEntry[] {
  const byColor = new Map<string, string[]>();
  for (const lab of labs) {
    const color = colorOf(lab);
    byColor.set(color, [...(byColor.get(color) ?? []), lab]);
  }
  const entries = [...byColor].map(([color, group]) => {
    const other = !group.every(hasOwnColor);
    return { label: other ? "Other labs" : (group[0] ?? ""), color, labs: group, other };
  });
  return [...entries.filter((e) => !e.other), ...entries.filter((e) => e.other)];
}
