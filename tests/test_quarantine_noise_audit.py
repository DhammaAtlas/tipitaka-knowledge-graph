import json
import sys
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from audit_quarantine_noise import classify, PACKS

class QuarantineNoiseAuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        index=json.loads((ROOT/'data/processed/verses.json').read_text())
        cls.rows={r['id']:(p,r) for p in PACKS for r in (index if p.index_key is None else index[p.index_key])[p.record_key]}
        cls.quarantine={(e['sutta_ref'],e['target_id']):e for e in json.loads((ROOT/'graph/needs_review.json').read_text()) if e['relation_type']=='mentions'}
        cls.verified={(e['sutta_ref'],e['target_id']):e for e in json.loads((ROOT/'graph/verified_graph.json').read_text())['edges'] if e['relation_type']=='mentions'}

    def test_known_pinned_prefix_receipts_are_review_hints_only(self):
        for ref,term in [('dhp38','sacca'),('dhp6','dana'),('dhp89','magga'),('dhp51','sukha'),('ud2.6#s03','punna'),('dhp51','citta')]:
            p,r=self.rows[ref];e=self.quarantine[ref,term]
            self.assertEqual(classify(r,p.adapter,term,e['status'],e['review_reason']),'possible_prefix_overlap_only')

    def test_never_touch_verified_even_same_prefix(self):
        for ref,term in [('dhp10','sacca'),('iti26#s02','dana'),('thig106.11#s06','sukha'),('bv1#s30','punna'),('dhp58','citta')]:
            p,r=self.rows[ref];e=self.verified[ref,term]
            self.assertIsNone(classify(r,p.adapter,term,e['status'],'bilingual_mention_not_matched'))

    def test_sense_review_preserved(self):
        ref,term='mnd1.5#s10','dhamma';p,r=self.rows[ref];e=self.quarantine[ref,term]
        self.assertEqual(e['review_reason'],'reviewed_lexical_sense_ambiguous')
        self.assertIsNone(classify(r,p.adapter,term,e['status'],e['review_reason']))
