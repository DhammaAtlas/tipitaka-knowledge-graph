#!/usr/bin/env python3
"""Deterministically reconcile quote-free candidate statistics in project docs.

Usage: python scripts/sync_docs.py [--check]
The report is authoritative for candidate counts. Historical release metadata
and the completion queue are authoritative for deployment status, and are
never rewritten by this script.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
START = "<!-- BEGIN GENERATED VERIFICATION STATS -->"
END = "<!-- END GENERATED VERIFICATION STATS -->"


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def count(value, label: str) -> int:
    if type(value) is not int or value < 0:
        raise ValueError(f"{label} must be a non-negative integer")
    return value


def collect(report: dict, report_sha: str) -> dict:
    """Select an explicitly allowlisted count-only projection of the report."""
    collection_rows = {}
    for identifier, row in report["collections"].items():
        if not isinstance(identifier, str) or not identifier.isascii() or not identifier:
            raise ValueError("Collection identifiers must be nonempty ASCII strings")
        collection_rows[identifier] = {
            "exact_receipts": count(row["receipt_count"], f"{identifier}.receipt_count"),
            "verified_edges": count(row["verified_edges"], f"{identifier}.verified_edges"),
            "semantic_claim_receipts": count(row["semantic"]["edges_with_receipts"], f"{identifier}.semantic.edges_with_receipts"),
            "lexical_mentions": count(row["lexical_mentions"], f"{identifier}.lexical_mentions"),
            "needs_review_edges": count(row["needs_review_edges"], f"{identifier}.needs_review_edges"),
        }

    semantic = report["semantic_summary"]
    tiers = report["node_tiers"]
    relations = report["verified_by_relation"]
    audit = report["integrity_audit"]
    if audit["status"] != "passed":
        raise ValueError("Cannot synchronize statistics from a failing integrity audit")
    result = {
        "source": "graph/verification_report.json",
        "report_sha256": report_sha,
        "source_commit": report["source_commit"],
        "scope": "Current verifier output; not evidence of a public deployment.",
        "physical_collections": len(collection_rows),
        "canonical_books": count(report["canonical_text_count"], "canonical_text_count"),
        "verified_nodes": count(report["verified_connected_nodes"], "verified_connected_nodes"),
        "verified_edges": count(report["verified_edges"], "verified_edges"),
        "structural_edges": count(relations["part_of"], "verified_by_relation.part_of"),
        "lexical_mentions": count(relations["mentions"], "verified_by_relation.mentions"),
        "semantic_claim_receipts": count(semantic["edges_with_receipts"], "semantic_summary.edges_with_receipts"),
        "distinct_semantic_triples": count(semantic["distinct_directed_triples"], "semantic_summary.distinct_directed_triples"),
        "distinct_semantic_supporting_receipts": count(semantic["distinct_supporting_verses"], "semantic_summary.distinct_supporting_verses"),
        "exact_receipts": count(report["total_exact_receipts"], "total_exact_receipts"),
        "needs_review_edges": count(report["needs_review_edges"], "needs_review_edges"),
        "canonical_entities": count(tiers["canonical"], "node_tiers.canonical"),
        "contextual_phrases": count(tiers["contextual_phrase"], "node_tiers.contextual_phrase"),
        "cross_text_hubs": count(report["cross_text_bridge_count"], "cross_text_bridge_count"),
        "hubs_in_all_canonical_books": count(report["all_canonical_text_bridge_count"], "all_canonical_text_bridge_count"),
        "hubs_in_all_physical_collections": count(report["all_collection_bridge_count"], "all_collection_bridge_count"),
        "integrity_audit": "passed",
        "isolated_nodes": count(audit["isolated_nodes"], "integrity_audit.isolated_nodes"),
        "collections": collection_rows,
    }
    for name in ("exact_receipts", "verified_edges", "semantic_claim_receipts", "lexical_mentions", "needs_review_edges"):
        if sum(row[name] for row in collection_rows.values()) != result[name]:
            raise ValueError(f"Report collection totals disagree for {name}")
    if result["structural_edges"] + result["lexical_mentions"] + result["semantic_claim_receipts"] != result["verified_edges"]:
        raise ValueError("Report verified relation totals disagree")
    return result


SUMMARY_ROWS = [
    ("Canonical books (partial scope is possible)", "canonical_books"),
    ("Physical collection shards", "physical_collections"),
    ("Verified connected nodes", "verified_nodes"),
    ("Verified edges", "verified_edges"),
    ("Structural edges", "structural_edges"),
    ("Lexical mentions", "lexical_mentions"),
    ("Semantic claim receipts", "semantic_claim_receipts"),
    ("Distinct directed semantic triples", "distinct_semantic_triples"),
    ("Distinct semantic supporting receipts", "distinct_semantic_supporting_receipts"),
    ("Exact bilingual receipts", "exact_receipts"),
    ("Quarantined candidates", "needs_review_edges"),
    ("Canonical entities", "canonical_entities"),
    ("Contextual phrases", "contextual_phrases"),
    ("Cross-text hubs", "cross_text_hubs"),
    ("Hubs in all indexed canonical books", "hubs_in_all_canonical_books"),
    ("Hubs in all indexed physical collections", "hubs_in_all_physical_collections"),
    ("Isolated exported nodes", "isolated_nodes"),
]


def markdown_stats(stats: dict, labels: dict, queue_link: str, *, per_collection: bool) -> str:
    lines = [
        "Generated from the current verifier output by `python scripts/sync_docs.py`. "
        f"These are **candidate** counts, not a deployment claim. The independently "
        f"recorded public release remains in [`latest_release`]({queue_link}).",
        "",
        "| Metric | Current verified candidate |",
        "|---|---:|",
    ]
    lines.extend(f"| {label} | {stats[key]:,} |" for label, key in SUMMARY_ROWS)
    lines.extend(["| Integrity audit | Passed |", ""])
    if per_collection:
        lines.extend([
            "<details>",
            "<summary>Current physical collection counts</summary>",
            "",
            "| Physical collection | Exact receipts | Verified edges | Semantic claim receipts | Lexical mentions | Quarantined |",
            "|---|---:|---:|---:|---:|---:|",
        ])
        for identifier, row in stats["collections"].items():
            label = labels.get(identifier, identifier).replace("|", "\\|").replace("\n", " ")
            lines.append(
                f"| {label} (`{identifier}`) | {row['exact_receipts']:,} | "
                f"{row['verified_edges']:,} | {row['semantic_claim_receipts']:,} | "
                f"{row['lexical_mentions']:,} | {row['needs_review_edges']:,} |"
            )
        lines.extend(["", "</details>", ""])
    return "\n".join(lines).rstrip() + "\n"


def replace_block(original: str, body: str) -> str:
    if original.count(START) != 1 or original.count(END) != 1:
        raise ValueError("Expected exactly one generated statistics marker pair")
    before, sep, after_start = original.partition(START)
    previous, sep, after = after_start.partition(END)
    if not sep:
        raise ValueError("Generated statistics markers are reversed")
    return before + START + "\n\n" + body + "\n" + END + after


def synchronized_files(root: Path) -> dict[Path, str]:
    report_path = root / "graph/verification_report.json"
    report_bytes = report_path.read_bytes()
    report = json.loads(report_bytes)
    stats = collect(report, hashlib.sha256(report_bytes).hexdigest())
    labels = report["research_context"]["scope"]["collections"]
    queue_path = root / "docs/INGESTION_QUEUE.json"
    queue = read_json(queue_path)
    # Historical completion records, status, order, timestamps, deployment identities
    # and release metrics remain untouched; only this designated section is replaced.
    queue["current_candidate"] = stats
    readme = root / "README.md"
    architecture = root / "docs/ARCHITECT_SNAPSHOT.md"
    return {
        readme: replace_block(readme.read_text(encoding="utf-8"), markdown_stats(stats, labels, "docs/INGESTION_QUEUE.json", per_collection=True)),
        architecture: replace_block(architecture.read_text(encoding="utf-8"), markdown_stats(stats, labels, "INGESTION_QUEUE.json", per_collection=False)),
        queue_path: json.dumps(queue, ensure_ascii=False, indent=2) + "\n",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail without writing if generated stats differ")
    parser.add_argument("--root", type=Path, default=ROOT, help=argparse.SUPPRESS)
    args = parser.parse_args()
    changes = []
    for path, expected in synchronized_files(args.root).items():
        if path.read_text(encoding="utf-8") != expected:
            changes.append(path.relative_to(args.root))
            if not args.check:
                path.write_text(expected, encoding="utf-8")
    if changes:
        print(("Stale documentation: " if args.check else "Synchronized: ") + ", ".join(map(str, changes)))
        if args.check:
            print("Run python scripts/sync_docs.py, then commit the generated changes.")
            return 1
    else:
        print("Verification statistics already synchronized.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
