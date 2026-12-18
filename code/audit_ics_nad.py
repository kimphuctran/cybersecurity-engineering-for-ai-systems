#!/usr/bin/env python3
"""Reproduce the two-file ICS-NAD source audit with Python's standard library."""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public_data" / "ics_nad"


def audit_file(item):
    path = DATA / item["filename"]
    raw = path.read_bytes()
    sha256 = hashlib.sha256(raw).hexdigest()
    md5 = hashlib.md5(raw).hexdigest()
    if sha256 != item["sha256"] or md5 != item["md5"]:
        raise ValueError(f"Source identity mismatch: {path.name}")
    if len(raw) != item["bytes"]:
        raise ValueError(f"Source length mismatch: {path.name}")
    with path.open(newline="", encoding="utf-8-sig") as stream:
        reader = csv.DictReader(stream)
        columns = list(reader.fieldnames or [])
        rows = list(reader)
    if not rows or "state" not in columns:
        raise ValueError(f"Missing observations or label column: {path.name}")
    if any(None in row or any(value is None for value in row.values()) for row in rows):
        raise ValueError(f"Malformed row: {path.name}")

    labels = Counter(row["state"] for row in rows)
    protocols = Counter(row["protocol"] for row in rows)
    by_protocol = defaultdict(Counter)
    for row in rows:
        by_protocol[row["protocol"]][row["state"]] += 1
    missing = {column: sum(not row[column].strip() for row in rows)
               for column in columns}
    starts = [float(row["start"]) for row in rows]
    ends = [float(row["end"]) for row in rows]
    exact_rows = [tuple(row[column] for column in columns) for row in rows]
    is_arp_shortcut = all((row["protocol"] == "ARP") == (row["state"] == "ARP")
                          for row in rows) and labels.get("ARP", 0) > 0
    return {
        "filename": path.name,
        "repository_path": item["repository_path"],
        "bytes": len(raw),
        "sha256": sha256,
        "published_md5_verified": True,
        "rows": len(rows),
        "columns": len(columns),
        "feature_columns": len(columns) - 1,
        "column_names": columns,
        "class_counts": dict(labels),
        "protocol_counts": dict(protocols),
        "protocol_by_label": {key: dict(value) for key, value in by_protocol.items()},
        "missing_by_column": {key: value for key, value in missing.items() if value},
        "exact_duplicate_rows": len(rows) - len(set(exact_rows)),
        "minimum_start": min(starts),
        "maximum_end": max(ends),
        "first_startDate": rows[0]["startDate"],
        "last_endDate": rows[-1]["endDate"],
        "decreases_in_start_order": sum(b < a for a, b in zip(starts, starts[1:])),
        "end_before_start": sum(end < start for start, end in zip(starts, ends)),
        "arp_protocol_exactly_matches_arp_label": is_arp_shortcut,
    }


def main():
    provenance = json.loads((DATA / "provenance.json").read_text())
    report = {
        "dataset_doi": provenance["doi"],
        "release": provenance["release"],
        "scope": "Source identity, schema, counts and preparation checks on two released CSV files.",
        "files": [audit_file(item) for item in provenance["files"]],
    }
    output = ROOT / "results" / "ics_nad_source_audit.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(report, indent=2) + "\n")
    for item in report["files"]:
        print(item["filename"], item["rows"], "rows;", item["class_counts"])
    print(output.relative_to(ROOT))


if __name__ == "__main__":
    main()
