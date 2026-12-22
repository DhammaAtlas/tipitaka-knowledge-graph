"""Documentation sync protects release history and detects candidate metric drift."""
import copy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from sync_docs import START, END, collect, synchronized_files, replace_block

REPORT = ROOT / "graph/verification_report.json"


class SyncDocsTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.report = json.loads(REPORT.read_text(encoding="utf-8"))
        self.history = {
            "schema_version": 1,
            "phases": [{"items": [{"id": "pending-test", "status": "pending", "units": [
                {"id": "completed-unit", "status": "done", "completed_at": "2026-01-01T10:00:00Z",
                 "receipt_count": 10, "site_version": "exact-release-version"},
                {"id": "pending-unit", "status": "pending"}
            ]}]}],
            "latest_release": {"verified_edges": 42, "exact_receipts": 5,
                               "public_asset_commit": "historical-asset"},
            "latest_graph_upgrade": {"name": "Historical release"},
        }
        (self.root / "graph").mkdir()
        (self.root / "docs").mkdir()
        self.write_report()
        for path in [self.root / "README.md", self.root / "docs/ARCHITECT_SNAPSHOT.md"]:
            path.write_text(f"Historical prose remains here.\n{START}\nstale stats\n{END}\nUnrelated notes.\n", encoding="utf-8")
        self.queue = self.root / "docs/INGESTION_QUEUE.json"
        self.queue.write_text(json.dumps(self.history, indent=2) + "\n", encoding="utf-8")

    def write_report(self):
        (self.root / "graph/verification_report.json").write_text(
            json.dumps(self.report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )

    def cli(self, *args):
        return subprocess.run(
            [sys.executable, str(ROOT / "scripts/sync_docs.py"), "--root", str(self.root), *args],
            capture_output=True, text=True
        )

    def test_actual_baseline_counts_and_strict_aggregate_validation(self):
        stats = collect(self.report, hashlib.sha256(REPORT.read_bytes()).hexdigest())
        self.assertEqual(stats["verified_edges"], self.report["verified_edges"])
        self.assertEqual(stats["exact_receipts"], self.report["total_exact_receipts"])
        self.assertEqual(stats["semantic_claim_receipts"], self.report["semantic_summary"]["edges_with_receipts"])
        self.assertEqual(stats["physical_collections"], len(self.report["collections"]))
        self.report["verified_edges"] += 1
        with self.assertRaisesRegex(ValueError, "totals disagree"):
            collect(self.report, "0" * 64)

    def test_check_fails_without_writes_then_sync_is_idempotent(self):
        before = {p: p.read_bytes() for p in [self.root / "README.md", self.root / "docs/ARCHITECT_SNAPSHOT.md", self.queue]}
        self.assertEqual(self.cli("--check").returncode, 1)
        self.assertEqual(before, {p: p.read_bytes() for p in before})
        self.assertEqual(self.cli().returncode, 0)
        after = {p: p.read_bytes() for p in before}
        self.assertEqual(self.cli("--check").returncode, 0)
        self.assertEqual(self.cli().returncode, 0)
        self.assertEqual(after, {p: p.read_bytes() for p in after})
        self.assertIn("Historical prose remains here.", (self.root / "README.md").read_text())
        self.assertIn("Unrelated notes.", (self.root / "README.md").read_text())

    def test_release_history_untouched_after_new_candidate(self):
        self.assertEqual(self.cli().returncode, 0)
        state = json.loads(self.queue.read_text())
        self.assertEqual({k: v for k, v in state.items() if k != "current_candidate"}, self.history)
        old_counts = state["current_candidate"]

        # Synthetic one-shard increment, isolated from production files.
        row = copy.deepcopy(next(iter(self.report["collections"].values())))
        self.report["collections"]["synthetic-test"] = row
        self.report["research_context"]["scope"]["collections"]["synthetic-test"] = "Synthetic test scope"
        self.report["total_exact_receipts"] += row["receipt_count"]
        self.report["verified_edges"] += row["verified_edges"]
        self.report["needs_review_edges"] += row["needs_review_edges"]
        self.report["semantic_summary"]["edges_with_receipts"] += row["semantic"]["edges_with_receipts"]
        self.report["verified_by_relation"]["mentions"] += row["lexical_mentions"]
        self.report["verified_by_relation"]["part_of"] += row["verified_edges"] - row["lexical_mentions"] - row["semantic"]["edges_with_receipts"]
        # Arbitrary private fields are not whitelisted into the generated documents.
        self.report["collections"]["synthetic-test"]["evidence_quote_sinhala"] = "DO-NOT-PUBLISH-THIS"
        self.write_report()
        self.assertEqual(self.cli("--check").returncode, 1)
        self.assertEqual(self.cli().returncode, 0)
        state = json.loads(self.queue.read_text())
        self.assertEqual({k: v for k, v in state.items() if k != "current_candidate"}, self.history)
        current = state["current_candidate"]
        self.assertEqual(current["physical_collections"], old_counts["physical_collections"] + 1)
        self.assertEqual(current["verified_edges"], old_counts["verified_edges"] + row["verified_edges"])
        self.assertNotEqual(current["report_sha256"], old_counts["report_sha256"])
        self.assertIn("synthetic-test", (self.root / "README.md").read_text())
        for path in synchronized_files(self.root):
            self.assertNotIn("DO-NOT-PUBLISH-THIS", path.read_text(encoding="utf-8"))

    def test_bad_audit_and_bad_markers_rejected(self):
        self.report["integrity_audit"]["status"] = "failed"
        with self.assertRaisesRegex(ValueError, "failing integrity audit"):
            collect(self.report, "0" * 64)
        with self.assertRaises(ValueError):
            replace_block("unmarked document", "body")
        with self.assertRaises(ValueError):
            replace_block(END + "\n" + START, "body")
        with self.assertRaises(ValueError):
            replace_block(START + START + END, "body")


if __name__ == "__main__":
    unittest.main()
