from typing import Final

ZIP_URL: Final = "https://epoch.ai/data/benchmark_data.zip"

BOOTSTRAP_SAMPLES: Final = 500
BOOTSTRAP_SEED: Final = 12345
BOOTSTRAP_CHUNKS: Final = 20
CI_LEVEL: Final = 0.90

RESAMPLES_PER_DRAW: Final = 10
RANK_MIN_BENCHMARKS: Final = 4
CORE_AREAS: Final = (
    ("Maths & reasoning", ("Mathematics", "Conceptual reasoning")),
    ("Coding", ("Software engineering",)),
    ("Agentic tasks", ("Agent", "Computer use")),
    ("Knowledge", ("World knowledge", "Science")),
)
HUB_PAGE_URL: Final = "https://epoch.ai/eci"
DOMAIN_PRESETS: Final = (
    ("software", "Software engineering ECI", "Software engineering"),
    ("math", "Math ECI", "Mathematics"),
)

SCHEMA_VERSION: Final = 3
SNAPSHOT_DIR: Final = "snapshots"
ARCHIVE_ASSET: Final = "benchmark_data.zip"
HUB_ASSET: Final = "epoch_benchmark_hub.js"
