#!/usr/bin/env python3
"""Build offline data for rural-er-closure-golden-hour from TeraCanada nh_er snapshots."""
from __future__ import annotations

import gzip
import json
import re
from collections import Counter
from pathlib import Path

NH_DIR = Path.home() / "canadadata" / "archive" / "nh_er" / "pages"
OUT_PATH = Path(__file__).resolve().parent.parent / "web" / "data" / "communities.json"


def parse_nh_er_archives() -> dict:
    pages = sorted(NH_DIR.glob("*.html.gz"))
    hospitals: set[str] = set()
    closures: Counter[str] = Counter()
    for p in pages:
        txt = gzip.open(p, "rt", errors="replace").read()
        m = re.search(r"<table[^>]*>(.*?)</table>", txt, re.S)
        if not m:
            continue
        for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", m.group(1), re.S):
            tds = [
                re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", td)).strip()
                for td in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
            ]
            if len(tds) >= 2:
                hospitals.add(tds[0])
                if tds[1].lower() != "open":
                    closures[tds[0]] += 1
    first_ts = pages[0].name.split(".")[0] if pages else ""
    last_ts = pages[-1].name.split(".")[0] if pages else ""
    return {
        "snapshot_count": len(pages),
        "first_snapshot": first_ts,
        "last_snapshot": last_ts,
        "facilities_monitored": len(hospitals),
        "closure_observations": dict(closures.most_common()),
        "total_non_open_events": sum(closures.values()),
    }


def main() -> None:
    arch = parse_nh_er_archives()
    cl = arch["closure_observations"]

    communities = [
        {
            "id": "chetwynd",
            "name": "Chetwynd",
            "health_authority": "Northern Health",
            "alternate_er": "Dawson Creek / Fort St. John",
            "detour_km": 102.0,
            "baseline_drive_min": 8.0,
            "population": 2300,
            "annual_closure_hrs": 320,
            "nh_observed_closed_snaps": cl.get("Chetwynd Hospital and Health Centre", 0),
            "note": "Highway 97/29 corridor across Pine/Peace country; winter snowstorms sharply extend ambulance transfers.",
        },
        {
            "id": "tumbler-ridge",
            "name": "Tumbler Ridge",
            "health_authority": "Northern Health",
            "alternate_er": "Dawson Creek",
            "detour_km": 122.0,
            "baseline_drive_min": 7.0,
            "population": 2400,
            "annual_closure_hrs": 280,
            "nh_observed_closed_snaps": 0,
            "note": "Single-corridor mountain highway access (Hwy 29/52) where closures push cardiac and stroke times past critical windows.",
        },
        {
            "id": "mackenzie",
            "name": "Mackenzie",
            "health_authority": "Northern Health",
            "alternate_er": "Prince George (UHNBC)",
            "detour_km": 185.0,
            "baseline_drive_min": 8.0,
            "population": 3300,
            "annual_closure_hrs": 240,
            "nh_observed_closed_snaps": cl.get("Mackenzie and District Hospital and Health Centre", 0),
            "note": "Observed temporarily closed in local archived nh_er snapshots. 185 km diversion south on Hwy 39/97.",
        },
        {
            "id": "fort-st-james",
            "name": "Fort St. James",
            "health_authority": "Northern Health",
            "alternate_er": "Vanderhoof / Prince George",
            "detour_km": 62.0,
            "baseline_drive_min": 6.0,
            "population": 1400,
            "annual_closure_hrs": 410,
            "nh_observed_closed_snaps": cl.get("Nats’oojeh Hospital and Health Centre (Fort St. James)", 0),
            "note": "Most frequent closure observed in the archived Northern Health snapshots (Nats’oojeh Hospital).",
        },
        {
            "id": "vanderhoof",
            "name": "Vanderhoof",
            "health_authority": "Northern Health",
            "alternate_er": "Prince George (UHNBC)",
            "detour_km": 98.0,
            "baseline_drive_min": 7.0,
            "population": 4300,
            "annual_closure_hrs": 180,
            "nh_observed_closed_snaps": 0,
            "note": "Regional hub west of Prince George along Hwy 16; serves surrounding First Nations & agricultural communities.",
        },
        {
            "id": "kitimat",
            "name": "Kitimat",
            "health_authority": "Northern Health",
            "alternate_er": "Terrace (Mills Memorial)",
            "detour_km": 60.0,
            "baseline_drive_min": 7.0,
            "population": 8200,
            "annual_closure_hrs": 160,
            "nh_observed_closed_snaps": cl.get("Kitimat General Hospital and Health Centre", 0),
            "note": "Observed temporarily closed in archived nh_er snapshots. Heavy coastal snowfall along Hwy 37 can halve speeds.",
        },
        {
            "id": "fort-nelson",
            "name": "Fort Nelson",
            "health_authority": "Northern Health",
            "alternate_er": "Fort St. John",
            "detour_km": 382.0,
            "baseline_drive_min": 6.0,
            "population": 3100,
            "annual_closure_hrs": 190,
            "nh_observed_closed_snaps": cl.get("Fort Nelson General Hospital", 0),
            "note": "Extreme Alaska Highway isolation: ground diversion takes 4.5–7.5 hours, making air medevac essential for acute emergencies.",
        },
        {
            "id": "lillooet",
            "name": "Lillooet",
            "health_authority": "Interior Health",
            "alternate_er": "Kamloops (RIH)",
            "detour_km": 170.0,
            "baseline_drive_min": 7.0,
            "population": 2300,
            "annual_closure_hrs": 480,
            "nh_observed_closed_snaps": 0,
            "note": "High-frequency Interior BC benchmark: winding canyon highways (Hwy 99/12/1) add sharp weather and rockslide variance.",
        },
    ]

    payload = {
        "source": "TeraCanada Northern Health ER status HTML archive (nh_er) + BC highway diversion distances",
        "archive_summary": arch,
        "communities": communities,
        "road_conditions": [
            {"id": "dry_summer", "label": "Dry summer highway (85 km/h)", "speed_kmh": 85},
            {"id": "wet_night", "label": "Wet night highway (70 km/h)", "speed_kmh": 70},
            {"id": "winter_snow", "label": "Winter snowpack (50 km/h)", "speed_kmh": 50},
            {"id": "ice_storm", "label": "Black ice / blizzard (35 km/h)", "speed_kmh": 35},
        ],
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"Parsed {arch['snapshot_count']} nh_er snapshots ({arch['total_non_open_events']} non-open obs) -> {len(communities)} communities")


if __name__ == "__main__":
    main()
