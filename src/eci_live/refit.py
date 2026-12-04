import os
from collections.abc import Iterator
from concurrent.futures import ProcessPoolExecutor
from contextlib import contextmanager
from dataclasses import dataclass
from itertools import repeat
from multiprocessing import get_context
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from eci import fit_eci_model, prepare_benchmark_data
from eci.fitting import DEFAULT_ANCHOR_MODEL_HIGH, DEFAULT_ANCHOR_MODEL_LOW

from eci_live import settings
from eci_live.schema import GroupScore, Weights

CLOSED_ACCESS = frozenset({"API access", "Hosted access (no API)", "Unreleased"})


@dataclass(frozen=True)
class Fit:
    data: pd.DataFrame
    eci: pd.DataFrame
    edi: pd.DataFrame
    draws: np.ndarray | None
    names: list[str]
    edi_draws: np.ndarray | None = None
    slope_draws: np.ndarray | None = None
    benchmarks: tuple[str, ...] = ()


def chunk_sizes(samples: int, chunks: int) -> list[int]:
    base, extra = divmod(samples, chunks)
    return [size for i in range(chunks) if (size := base + (i < extra)) > 0]


def chunk_seeds(seed: int, chunks: int) -> list[int]:
    return [int(s.generate_state(1)[0]) for s in np.random.SeedSequence(seed).spawn(chunks)]


BLAS_THREAD_VARIABLES = ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS")


@contextmanager
def _one_blas_thread_in_children() -> Iterator[None]:
    saved = {name: os.environ.get(name) for name in BLAS_THREAD_VARIABLES}
    os.environ.update(dict.fromkeys(BLAS_THREAD_VARIABLES, "1"))
    try:
        yield
    finally:
        for name, value in saved.items():
            if value is None:
                os.environ.pop(name, None)
            else:
                os.environ[name] = value


def _chunk(data: pd.DataFrame, size: int, seed: int) -> tuple[pd.DataFrame, pd.DataFrame, Any]:
    eci_df, edi_df, draws = fit_eci_model(
        data, bootstrap_samples=size, bootstrap_seed=seed, ci_level=settings.CI_LEVEL
    )
    return eci_df, edi_df, draws


def fit(zip_path: Path, bootstrap_samples: int, workers: int | None = None) -> Fit:
    data = prepare_benchmark_data(zip_path)
    sizes = chunk_sizes(bootstrap_samples, settings.BOOTSTRAP_CHUNKS)
    if not sizes:
        eci_df, edi_df, _ = fit_eci_model(data, bootstrap_samples=0)
        return Fit(data, eci_df, edi_df, None, [])
    seeds = chunk_seeds(settings.BOOTSTRAP_SEED, len(sizes))
    workers = min(workers or os.process_cpu_count() or 1, len(sizes))
    if workers == 1:
        parts = list(map(_chunk, repeat(data), sizes, seeds))
    else:
        with (
            _one_blas_thread_in_children(),
            ProcessPoolExecutor(workers, mp_context=get_context("spawn")) as pool,
        ):
            parts = list(pool.map(_chunk, repeat(data), sizes, seeds))
    eci_df, edi_df, first = parts[0]
    central = eci_df.set_index("Model")["eci"]
    for other, _, draws in parts[1:]:
        if (
            draws["model_names"] != first["model_names"]
            or draws["benchmark_names"] != first["benchmark_names"]
        ):
            raise RuntimeError("bootstrap chunks disagree on the fit's models or benchmarks")
        if not np.allclose(
            other.set_index("Model")["eci"].reindex(central.index), central, rtol=0, atol=1e-9
        ):
            raise RuntimeError("bootstrap chunks disagree on the central fit")
    return Fit(
        data=data,
        eci=eci_df,
        edi=edi_df,
        draws=np.concatenate([draws["eci"] for _, _, draws in parts]),
        names=list(first["model_names"]),
        edi_draws=np.concatenate([draws["edi"] for _, _, draws in parts]),
        slope_draws=np.concatenate([draws["slope"] for _, _, draws in parts]),
        benchmarks=tuple(first["benchmark_names"]),
    )


def fit_scores(result: Fit) -> pd.DataFrame:
    per_model = result.data.groupby("Model").agg(
        benchmarks=("benchmark", "nunique"), date=("date", "max")
    )
    scores = result.eci.set_index("Model")[["eci"]]
    if result.draws is not None:
        tail = (1 - settings.CI_LEVEL) / 2
        low, high = np.quantile(result.draws, [tail, 1 - tail], axis=0)
        ci = pd.DataFrame(
            {"eci_ci_low": low, "eci_ci_high": high}, index=pd.Index(result.names, name="Model")
        )
        anchors = ci.index.isin([DEFAULT_ANCHOR_MODEL_LOW, DEFAULT_ANCHOR_MODEL_HIGH])
        ci.loc[anchors, ["eci_ci_low", "eci_ci_high"]] = np.nan
        scores = scores.join(ci).join(rank_stats(result.draws, result.names))
    return scores.join(per_model)


def rank_stats(eci_draws: np.ndarray, names: list[str]) -> pd.DataFrame:
    ranks = (-eci_draws).argsort(axis=1).argsort(axis=1) + 1
    tail = (1 - settings.CI_LEVEL) / 2
    low, high = np.quantile(ranks, [tail, 1 - tail], axis=0)
    return pd.DataFrame(
        {
            "rank_low": np.floor(low).astype(int),
            "rank_high": np.ceil(high).astype(int),
            "p_first": (ranks == 1).mean(axis=0).round(3),
        },
        index=pd.Index(names, name="Model"),
    )


def weights_of(accessibility: str | None) -> Weights:
    if accessibility is None:
        return "unknown"
    if accessibility.startswith("Open weights"):
        return "open"
    return "closed" if accessibility in CLOSED_ACCESS else "unknown"


def lab_of(organization: str | None) -> str:
    return organization.split(",")[0].strip() if organization else "Unknown"


def group_scores(result: Fit) -> list[GroupScore]:
    frame = fit_scores(result).sort_values("eci", ascending=False)
    return [
        GroupScore(
            name=str(name),
            eci=round(float(row["eci"]), 2),
            ci_low=_number(row.get("eci_ci_low")),
            ci_high=_number(row.get("eci_ci_high")),
            benchmarks=int(row["benchmarks"]),
        )
        for name, row in frame.iterrows()
    ]


def _number(value: Any) -> float | None:
    return None if value is None or pd.isna(value) else round(float(value), 2)
