"""Check manually reviewed quote-free claim-context annotations, not new graph edges."""
from collections import Counter
import csv
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FIELDS = (
    "sutta_ref", "source_id", "target_id", "relation_type",
    "context", "speaker", "bilingual_sha256", "scope_sha256", "review_note",
)
KEY = FIELDS[:4]
STRUCTURAL = {"mentions", "part_of"}
HEX = re.compile(r"[0-9a-f]{64}\Z")
CONTEXTS = {"narrative_character_speech"}


def digest(value):
    return sha256(json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).hexdigest()


def read_annotations(path):
    with path.open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream, delimiter="\t", strict=True)
        if tuple(reader.fieldnames or ()) != FIELDS:
            raise ValueError("Unexpected annotation header")
        return list(reader)


def audit(graph, annotations):
    """Revalidate against verified graph only; missing rows remain unclassified."""
    index = {}
    for edge in graph["edges"]:
        key = tuple(edge[k] for k in KEY)
        if key in index:
            raise ValueError("Duplicate edge identity in verified input")
        index[key] = edge

    seen = set()
    counts = Counter()
    for row in annotations:
        if set(row) != set(FIELDS) or any(not isinstance(row[k], str) or not row[k].strip() for k in FIELDS):
            raise ValueError("Malformed annotation")
        key = tuple(row[k] for k in KEY)
        if key in seen:
            raise ValueError(f"Duplicate annotation: {key}")
        seen.add(key)
        edge = index.get(key)
        if not edge or edge["status"] != "verified" or edge["relation_type"] in STRUCTURAL:
            raise ValueError(f"Annotation does not identify a verified semantic edge: {key}")
        if row["context"] not in CONTEXTS or not row["speaker"].isascii():
            raise ValueError(f"Unsupported reviewed context or speaker ID: {key}")
        if not all(HEX.fullmatch(row[k]) for k in ("bilingual_sha256", "scope_sha256")):
            raise ValueError(f"Invalid annotation digest: {key}")
        if digest([edge["evidence_quote_pali"], edge["evidence_quote_sinhala"]]) != row["bilingual_sha256"]:
            raise ValueError(f"Changed bilingual receipt: {key}")
        if digest([edge.get("editorial_scope"), edge.get("editorial_conditions", [])]) != row["scope_sha256"]:
            raise ValueError(f"Changed editorial interpretation: {key}")
        counts[row["context"]] += 1

    total = sum(e["status"] == "verified" and e["relation_type"] not in STRUCTURAL for e in graph["edges"])
    return {
        "reviewed_context_annotations": len(seen),
        "unclassified_semantic_edges": total - len(seen),
        "by_context": dict(sorted(counts.items())),
        "note": "Annotations are reviewed context notes only; no graph, source or doctrinal inference changes.",
    }


if __name__ == "__main__":
    graph = json.loads((ROOT / "graph/verified_graph.json").read_text(encoding="utf-8"))
    print(json.dumps(audit(graph, read_annotations(ROOT / "graph/claim_genre.tsv")), indent=2))
