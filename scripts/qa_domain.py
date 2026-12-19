#!/usr/bin/env python3
"""Domain QA invariants for rural-er-closure-golden-hour."""
import json
import math
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "web" / "data" / "communities.json"


def main() -> None:
    d = json.loads(DATA.read_text(encoding="utf-8"))
    arch = d["archive_summary"]
    assert arch["snapshot_count"] >= 50
    assert arch["facilities_monitored"] == 18
    assert len(d["communities"]) == 8
    for c in d["communities"]:
        assert math.isfinite(c["detour_km"]) and c["detour_km"] >= 30
        assert c["annual_closure_hrs"] > 0
    print(f"OK: {arch['snapshot_count']} nh_er snapshots, {arch['total_non_open_events']} non-open obs, 8 communities")


if __name__ == "__main__":
    main()
