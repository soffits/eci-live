from typing import Literal, NotRequired, TypedDict

Weights = Literal["open", "closed", "unknown"]


class InputInfo(TypedDict):
    url: str
    sha256: str
    fetched_at: str
    last_modified: str | None
    archive_url: str | None


class FitInfo(TypedDict):
    eci_public_commit: str
    bootstrap_samples: int
    bootstrap_seed: int
    bootstrap_chunks: int
    ci_level: float
    resamples_per_draw: int
    rank_min_benchmarks: int


class BuildInfo(TypedDict):
    commit: str | None
    run_url: str | None


class ModelScore(TypedDict):
    version: str
    name: str
    group: str
    effort: str | None
    effort_rank: int
    pro: bool
    lab: str
    release_date: str | None
    eci: float
    ci_low: float | None
    ci_high: float | None
    benchmarks: int
    borrowed: int
    rank_low: int | None
    rank_high: int | None
    p_first: float | None
    weights: Weights
    accessibility: str | None
    missing_areas: list[str] | None


class CoreArea(TypedDict):
    name: str
    domains: list[str]


class GroupScore(TypedDict):
    name: str
    eci: float
    ci_low: float | None
    ci_high: float | None
    benchmarks: int


class DomainBenchmark(TypedDict):
    benchmark: str
    hub_id: str | None
    domains: list[str]
    percentage: bool
    listed: bool


class DomainScore(TypedDict):
    version: str
    eci: float
    ci_low: float | None
    ci_high: float | None
    benchmarks: int


class Preset(TypedDict):
    id: str
    label: str
    domain: str
    benchmarks: list[str]
    scores: list[DomainScore]


class Domains(TypedDict):
    hub_page: str
    hub_module: InputInfo
    resamples_per_draw: int
    seed: int
    benchmarks: list[DomainBenchmark]
    presets: list[Preset]


class Snapshot(TypedDict):
    schema: int
    id: str
    input: InputInfo
    fit: FitInfo
    build: BuildInfo
    models: list[ModelScore]
    groups: list[GroupScore]
    core_areas: list[CoreArea]
    domains: NotRequired[Domains]
    folded: dict[str, str]


class SnapshotRef(TypedDict):
    id: str
    fetched_at: str
    sha256: str


class SiteData(TypedDict):
    latest: Snapshot
    snapshots: list[SnapshotRef]
    previous_eci: dict[str, float]
    first_seen: dict[str, str]
    slugs: dict[str, str]
    redirects: dict[str, str]


class BenchmarkResult(TypedDict):
    id: str
    benchmark: str
    score: float
    score_column: str
    stderr: float | None
    log_url: str | None
    source: str | None
    source_url: str | None
    run_at: str | None
    normalized: float | None
    used: bool
    reason: str | None
    borrowed_from: str | None


class FitTerm(TypedDict):
    benchmark: str
    edi: float
    slope: float
    actual: float
    predicted: float
    borrowed_from: str | None


class HistoryPoint(TypedDict):
    snapshot: str
    fetched_at: str
    eci: float
    ci_low: float | None
    ci_high: float | None


class ModelDetail(TypedDict):
    version: str
    name: str
    snapshot: str
    organization: str | None
    country: str | None
    training_compute_flop: float | None
    history: list[HistoryPoint]
    fit: list[FitTerm]
    results: list[BenchmarkResult]


class FitBenchmark(TypedDict):
    name: str
    edi: float
    slope: float
    domains: list[str]


class FitModel(TypedDict):
    version: str
    country: str | None
    training_compute_flop: float | None


class FitData(TypedDict):
    snapshot: str
    benchmarks: list[FitBenchmark]
    models: list[FitModel]
    results: list[tuple[int, int, float]]
