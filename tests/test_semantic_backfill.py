"""Require a substantive, provenance-preserving canonical semantic backfill."""
import json
from collections import Counter
from pathlib import Path
from unittest import TestCase

ROOT = Path(__file__).resolve().parents[1]

class SemanticBackfillTests(TestCase):
    def test_coverage_in_all_three_books(self):
        report = json.loads((ROOT / "graph/verification_report.json").read_text())
        graph = json.loads((ROOT / "graph/verified_graph.json").read_text())
        canonical = {n["id"] for n in graph["nodes"] if n.get("node_tier") == "canonical"}
        families = {"snp", "thag", "khp"}
        legacy = {
            ("snp3.8#s13", "grief", "dukkha", "conditions"),
            ("thag4.10#s02", "akusala", "niraya", "leads_to"),
            ("thag6.5#s02", "tanha", "grief", "conditions"),
            ("thag7.5#s06", "magga", "ending_suffering", "leads_to"),
        }
        counts = Counter()
        for e in graph["edges"]:
            family = graph["record_metadata"][e["sutta_ref"]]["collection"].split("-")[0]
            if family not in families or e["relation_type"] in {"mentions", "part_of"}:
                continue
            key = tuple(e[k] for k in ("sutta_ref", "source_id", "target_id", "relation_type"))
            if key not in legacy:
                self.assertIn(e["source_id"], canonical)
                self.assertIn(e["target_id"], canonical)
            self.assertTrue(e["editorial_scope"].strip())
            self.assertTrue(e["evidence_quote_pali"].strip())
            self.assertTrue(e["evidence_quote_sinhala"].strip())
            counts[family] += 1
        # The baseline held five Sn, one Khp, and twelve Theragatha claims.
        # The book-level minima prevent a total driven by just one book.
        self.assertGreaterEqual(counts["snp"], 35)
        self.assertGreaterEqual(counts["khp"], 10)
        self.assertGreaterEqual(counts["thag"], 35)
        self.assertGreaterEqual(sum(counts.values()), 99)
        self.assertEqual(report["integrity_audit"]["status"], "passed")
