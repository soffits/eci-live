export type Weights = "open" | "closed" | "unknown";

export interface ModelScore {
  version: string;
  name: string;
  group: string;
  effort: string | null;
  effort_rank: number;
  pro: boolean;
  lab: string;
  release_date: string | null;
  eci: number;
  ci_low: number | null;
  ci_high: number | null;
  benchmarks: number;
  borrowed: number;
  rank_low: number | null;
  rank_high: number | null;
  p_first: number | null;
  weights: Weights;
  accessibility: string | null;
  missing_areas: string[] | null;
}

export interface CoreArea {
  name: string;
  domains: string[];
}

export interface GroupScore {
  name: string;
  eci: number;
  ci_low: number | null;
  ci_high: number | null;
  benchmarks: number;
}

export interface DomainBenchmark {
  benchmark: string;
  hub_id: string | null;
  domains: string[];
  percentage: boolean;
  listed: boolean;
}

export interface DomainScore {
  version: string;
  eci: number;
  ci_low: number | null;
  ci_high: number | null;
  benchmarks: number;
}

export interface Preset {
  id: string;
  label: string;
  domain: string;
  benchmarks: string[];
  scores: DomainScore[];
}

export interface InputInfo {
  url: string;
  sha256: string;
  fetched_at: string;
  last_modified: string | null;
  archive_url: string | null;
}

export interface Domains {
  hub_page: string;
  hub_module: InputInfo;
  resamples_per_draw: number;
  seed: number;
  benchmarks: DomainBenchmark[];
  presets: Preset[];
}

export interface Snapshot {
  schema: number;
  id: string;
  input: InputInfo;
  fit: {
    eci_public_commit: string;
    bootstrap_samples: number;
    bootstrap_seed: number;
    bootstrap_chunks: number;
    ci_level: number;
    resamples_per_draw: number;
    rank_min_benchmarks: number;
  };
  build: { commit: string | null; run_url: string | null };
  models: ModelScore[];
  groups: GroupScore[];
  core_areas: CoreArea[];
  domains?: Domains;
  folded: Record<string, string>;
}

export interface SiteData {
  latest: Snapshot;
  snapshots: { id: string; fetched_at: string; sha256: string }[];
  previous_eci: Record<string, number>;
  first_seen: Record<string, string>;
  slugs: Record<string, string>;
  redirects: Record<string, string>;
}

export interface BenchmarkResult {
  id: string;
  benchmark: string;
  score: number;
  score_column: string;
  stderr: number | null;
  log_url: string | null;
  source: string | null;
  source_url: string | null;
  run_at: string | null;
  normalized: number | null;
  used: boolean;
  reason: string | null;
  borrowed_from: string | null;
}

export interface FitTerm {
  benchmark: string;
  edi: number;
  slope: number;
  actual: number;
  predicted: number;
  borrowed_from: string | null;
}

export interface HistoryPoint {
  snapshot: string;
  fetched_at: string;
  eci: number;
  ci_low: number | null;
  ci_high: number | null;
}

export interface ModelDetail {
  version: string;
  name: string;
  snapshot: string;
  organization: string | null;
  country: string | null;
  training_compute_flop: number | null;
  history: HistoryPoint[];
  fit: FitTerm[];
  results: BenchmarkResult[];
}

export interface FitBenchmark {
  name: string;
  edi: number;
  slope: number;
  domains: string[];
}

export interface FitData {
  snapshot: string;
  benchmarks: FitBenchmark[];
  models: { version: string; country: string | null; training_compute_flop: number | null }[];
  results: [number, number, number][];
}

export interface Row extends ModelScore {
  general_eci: number | null;
  country: string | null;
  training_compute_flop: number | null;
  rank: number | null;
  gaps: string[];
  released: number | null;
  isNew: boolean;
  tiedFirst: boolean;
  delta: number | null;
}

const DAY_MS = 86_400_000;

export function toRows(data: SiteData, newWithinDays: number, fit?: FitData | null): Row[] {
  const asOf = Date.parse(data.latest.input.fetched_at);
  const facts = new Map(
    fit?.snapshot === data.latest.id ? fit.models.map((m) => [m.version, m]) : [],
  );
  return data.latest.models.map((m, i) => {
    const released = m.release_date ? Date.parse(m.release_date) : null;
    const previous = data.previous_eci[m.version];
    return {
      ...m,
      general_eci: m.eci,
      country: facts.get(m.version)?.country ?? null,
      training_compute_flop: facts.get(m.version)?.training_compute_flop ?? null,
      rank: i + 1,
      gaps: [],
      released,
      isNew: released !== null && asOf - released <= newWithinDays * DAY_MS,
      tiedFirst: m.rank_low === 1,
      delta: previous === undefined ? null : m.eci - previous,
    };
  });
}

const DATA_FETCH: RequestInit = { cache: "no-cache" };

export async function loadDetail(slug: string): Promise<ModelDetail> {
  const response = await fetch(`${import.meta.env.BASE_URL}models/${slug}.json`, DATA_FETCH);
  if (!response.ok) throw new Error(`models/${slug}.json: HTTP ${response.status}`);
  return response.json();
}

export async function loadFitData(): Promise<FitData | null> {
  const response = await fetch(`${import.meta.env.BASE_URL}fit.json`, DATA_FETCH);
  return response.ok ? response.json() : null;
}

export async function loadSiteData(): Promise<SiteData> {
  const response = await fetch(`${import.meta.env.BASE_URL}eci.json`, DATA_FETCH);
  if (!response.ok) throw new Error(`eci.json: HTTP ${response.status}`);
  return response.json();
}
