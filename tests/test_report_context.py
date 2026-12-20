"""Check the generated public audit against the actual verified graph."""
import json
import unittest
from source_ranges import OPTIONAL_FIELDS, source_anchors
from collections import Counter
from pathlib import Path

GRAPH = Path(__file__).resolve().parents[1] / 'graph'


class ResearchContextTest(unittest.TestCase):
    def test_quote_free_index_matches_verified_graph(self):
        report = json.loads((GRAPH/'verification_report.json').read_text(encoding='utf-8'))
        graph = json.loads((GRAPH/'verified_graph.json').read_text(encoding='utf-8'))
        context = report['research_context']
        def key(src, dst, kind, ref):
            return src, dst, kind, ref
        expected = {key(e['source_id'], e['target_id'], e['relation_type'], e['sutta_ref'])
                    for e in graph['edges'] if e['relation_type'] not in {'part_of','mentions'}}
        claims = context['semantic_claim_index']
        self.assertEqual(len(claims), len(expected))
        self.assertEqual(expected, {key(x['source_id'], x['target_id'], x['relation_type'], x['receipt']['ref'])
                                    for x in claims})
        self.assertEqual(Counter(x['relation_type'] for x in claims), report['semantic_summary']['relations'])
        self.assertEqual(set(report['all_collection_bridge_ids']),
                         {k for k,v in context['cross_text_hubs'].items() if v['appears_in_all_collections']})
        self.assertEqual(sum(context['review_backlog']['by_collection'].values()), report['needs_review_edges'])
        self.assertEqual({k:v['sha256'] for k,v in context['scope']['source_files'].items()}, report['source_sha256'])
        receipts = [x['receipt'] for x in claims]
        for entity, hub in context['cross_text_hubs'].items():
            for collection, entry in hub['by_collection'].items():
                edges = [e for e in graph['edges'] if entity in (e['source_id'],e['target_id'])
                         and graph['record_metadata'][e['sutta_ref']]['collection'] == collection]
                refs = {e['sutta_ref'] for e in edges}
                self.assertEqual(len(edges), entry['verified_edges'])
                self.assertEqual(len(refs), entry['distinct_receipts'])
                self.assertTrue(all(r['ref'] in refs for r in entry['sample_receipts']))
                receipts.extend(entry['sample_receipts'])
        for receipt in receipts:
            metadata = graph['record_metadata'][receipt['ref']]
            self.assertEqual(set(receipt), {'ref','collection','sutta_id','unit','source_pali','source_sinhala'} | (OPTIONAL_FIELDS & metadata.keys()))
            for key in OPTIONAL_FIELDS:
                self.assertEqual(receipt.get(key), metadata.get(key))
            anchors=source_anchors(metadata)
            self.assertEqual(receipt['source_pali'], 'https://tipitaka.lk/'+anchors['pali']+'/pali')
            self.assertEqual(receipt['source_sinhala'], 'https://tipitaka.lk/'+anchors['sinhala']+'/sinh')
        self.assertNotIn('evidence_quote', json.dumps(context))
