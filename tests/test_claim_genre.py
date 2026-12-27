"""Reviewed context notes do not turn narrative speech into doctrinal assertions."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from audit_claim_genre import audit, digest, read_annotations


class ClaimGenreTest(unittest.TestCase):
    def setUp(self):
        self.edge = {
            "sutta_ref": "test1", "source_id": "giving", "target_id": "virtue",
            "relation_type": "conditions", "status": "verified",
            "evidence_quote_pali": "synthetic-pali", "evidence_quote_sinhala": "synthetic-sinhala",
            "editorial_scope": "synthetic scope", "editorial_conditions": ["synthetic qualification"],
        }
        self.graph = {"edges": [self.edge]}
        self.annotation = {
            **{k: self.edge[k] for k in ("sutta_ref", "source_id", "target_id", "relation_type")},
            "context": "narrative_character_speech", "speaker": "test_character",
            "bilingual_sha256": digest([self.edge["evidence_quote_pali"], self.edge["evidence_quote_sinhala"]]),
            "scope_sha256": digest([self.edge["editorial_scope"], self.edge["editorial_conditions"]]),
            "review_note": "The test speaker, not a general prescription.",
        }

    def test_exact_edge_and_unclassified_not_inferred(self):
        another = {**self.edge, "sutta_ref": "test2"}
        self.graph["edges"].append(another)
        before = deepcopy(self.graph)
        result = audit(self.graph, [self.annotation])
        self.assertEqual(result["reviewed_context_annotations"], 1)
        self.assertEqual(result["unclassified_semantic_edges"], 1)
        self.assertEqual(self.graph, before)

    def test_reject_changed_evidence_or_editorial_scope(self):
        for field, changed in (
            ("evidence_quote_pali", "changed"), ("evidence_quote_sinhala", "changed"),
            ("editorial_scope", "changed"), ("editorial_conditions", []),
        ):
            with self.subTest(field=field):
                with self.assertRaises(ValueError):
                    audit({"edges": [{**self.edge, field: changed}]}, [self.annotation])

    def test_reject_unverified_missing_reversed_and_duplicate(self):
        for graph, annotations in (
            ({"edges": []}, [self.annotation]),
            ({"edges": [{**self.edge, "status": "needs_review"}]}, [self.annotation]),
            (self.graph, [{**self.annotation, "source_id": "virtue", "target_id": "giving"}]),
            (self.graph, [self.annotation, self.annotation]),
            (self.graph, [{**self.annotation, "context": "allegory"}]),
        ):
            with self.subTest(annotations=annotations):
                with self.assertRaises(ValueError):
                    audit(graph, annotations)

    def test_current_frozen_verified_graph_annotations(self):
        graph = json.loads((ROOT / "graph/verified_graph.json").read_text(encoding="utf-8"))
        annotations = read_annotations(ROOT / "graph/claim_genre.tsv")
        self.assertGreaterEqual(len(annotations), 4)
        result = audit(graph, annotations)
        self.assertEqual(result["reviewed_context_annotations"], len(annotations))
