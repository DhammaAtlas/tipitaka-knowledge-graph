"""Verify that the public export gate detects structural corruption."""
from copy import deepcopy
import json
from pathlib import Path
import sys
from unittest import TestCase

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from integrity_audit import audit_verified_graph

class IntegrityAuditTest(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text(encoding='utf-8'))
        cls.catalog=json.loads((ROOT/'graph/nodes.json').read_text(encoding='utf-8'))
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text(encoding='utf-8'))

    def test_published_audit_matches_actual_export(self):
        audit=audit_verified_graph(self.graph,self.report['research_context'],self.catalog)
        self.assertEqual(audit,self.report['integrity_audit'])
        self.assertEqual(audit['status'],'passed')
        self.assertEqual(audit['nodes_checked'],sum(audit['weak_component_sizes']))
        self.assertEqual(audit['entities_checked'],audit['entities_with_complete_labels'])
        self.assertEqual(audit['catalog_entities_checked'],363)
        self.assertEqual(audit['catalog_entities_with_complete_labels'],363)
        self.assertEqual(audit['public_source_link_pairs_checked'],audit['valid_public_source_link_pairs'])
        self.assertEqual(audit['receipt_anchors_checked'],17355+77+23+55+123+59+151+130+112)

    def test_missing_labels_orphans_and_duplicates_fail(self):
        broken=deepcopy(self.graph)
        node=next(n for n in broken['nodes'] if n.get('node_tier'))
        broken['nodes'].append({**node,'id':'orphan','name_pali':' '})
        broken['edges'].append(dict(broken['edges'][0]))
        audit=audit_verified_graph(broken,self.report['research_context'])
        self.assertEqual(audit['status'],'failed')
        self.assertEqual(audit['isolated_nodes'],1)
        self.assertEqual(audit['duplicate_edge_ids'],1)
        self.assertEqual(audit['entities_with_incomplete_labels'],1)

    def test_separate_receipts_can_corroborate_without_duplicates(self):
        audit=audit_verified_graph(self.graph,self.report['research_context'])
        self.assertEqual(audit['duplicate_edge_ids'],0)
        self.assertEqual(audit['inverted_duplicate_semantic_triples'],0)
        broken=deepcopy(self.graph)
        e=next(e for e in broken['edges'] if e['relation_type']=='causes')
        broken['edges'].append(dict(e,source_id=e['target_id'],target_id=e['source_id']))
        audit=audit_verified_graph(broken,self.report['research_context'])
        self.assertEqual(audit['inverted_duplicate_semantic_triples'],1)

    def test_invalid_cross_book_relabeled_and_missing_links_fail(self):
        broken=deepcopy(self.graph)
        ctx=deepcopy(self.report['research_context'])
        broken['anchors']['dhp1']='kn-ud/0-6'
        ctx['semantic_claim_index'][0]['receipt']['source_pali']='http://tipitaka.lk/kn-dhp/0-6/pali'
        ctx['semantic_claim_index'].pop(1)
        audit=audit_verified_graph(broken,ctx)
        self.assertEqual(audit['invalid_or_missing_anchors'],1)
        self.assertGreaterEqual(audit['invalid_public_source_link_pairs'],1)
        self.assertEqual(audit['missing_public_claim_receipts'],1)
