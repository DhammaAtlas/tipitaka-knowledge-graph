import copy
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import receipt_index, record_metadata
from extract_graph import GRAPH, extract_nodes
from verify_graph import trusted_index, verify
from udana_graph import contextual_epithet

class CombinedPipelineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index=trusted_index()
        cls.receipt=receipt_index(cls.index)
        cls.meta=record_metadata(cls.index)
        cls.graph=json.loads((GRAPH/'verified_graph.json').read_text())
        cls.nodes=extract_nodes(cls.index) # Negative receipt checks need only the expected node inventory.

    def test_all_canonical_sources_and_bilingual_pairs_present(self):
        g=self.graph
        self.assertEqual(len(self.index['udana']['chapters']),8)
        self.assertEqual(len(self.index['udana']['suttas']),80)
        self.assertEqual(len(self.index['udana']['segments']),618)
        self.assertEqual(sum(r.startswith(('dhp','ud')) for r in g['anchors']),1041)
        self.assertEqual(g['record_metadata'],self.meta)
        self.assertTrue({'dhp','ud'} <= set(g['collections']))
        for e in g['edges']:
            r=self.receipt[e['sutta_ref']]
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))

    def test_sutta_segment_and_explicit_fallback_rules(self):
        self.assertEqual(self.meta['ud1.1#s01']['bjt_anchor'],'kn-ud/0-8')
        self.assertEqual(self.meta['ud6.5#s01']['bjt_anchor'],'kn-ud/67-2')
        self.assertEqual(self.meta['ud6.6#s01']['bjt_anchor'],'kn-ud/68-12')
        self.assertEqual({r['sutta_id'] for r in self.index['udana']['segments'] if r['anchor_origin']=='bjt_heading_fallback'},
            {'ud6.5','ud6.6'})
        self.assertEqual(self.index['udana']['sinhala_only_placeholders_excluded'],[[34,1],[65,6]])
        self.assertNotIn('ud1.1',self.graph['anchors'])
        self.assertEqual(self.index['udana']['unnumbered_summary_rows_excluded'],11)
        self.assertEqual(sum(e['relation_type']=='part_of' and e['sutta_ref'].startswith('ud') for e in self.graph['edges']),698)

    def test_cross_text_shared_ids_and_counts(self):
        sem=[e for e in self.graph['edges'] if e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(sum(e['sutta_ref'].startswith('dhp') for e in sem),82)
        self.assertEqual(sum(e['sutta_ref'].startswith('ud') for e in sem),43) # Four ninth-expansion and three separately pinned sixteenth-expansion claims.
        friendship_claims = {(e['sutta_ref'], e['target_id'], e['relation_type'])
                             for e in sem if e['sutta_ref'].startswith('ud') and e['source_id']=='good_friendship'}
        self.assertEqual(friendship_claims, {
            ('ud4.1#s07','vimutti','conditions'),
            ('ud4.1#s13','sila','conditions'),
            ('ud4.1#s14','energy','conditions'),
            ('ud4.1#s15','panna','conditions'),
        })
        self.assertEqual(sum(e['sutta_ref'].startswith('ud') and e['source_id']!='good_friendship' for e in sem),39)
        self.assertEqual(
            [(e['source_id'],e['relation_type'],e['target_id']) for e in sem
             if e['sutta_ref']=='ud3.10#s10' and e['target_id']=='craving_for_becoming'],
            [('panna','quells','craving_for_becoming')])
        tanha={e['sutta_ref'][:2] for e in sem if e['source_id']=='tanha'}
        self.assertTrue({'dh','ud'} <= tanha)
        self.assertEqual(sum(n['id']=='tanha' for n in self.graph['nodes']),1)
        citta_books={self.meta[e['sutta_ref']]['collection'] for e in self.graph['edges'] if e['relation_type']=='mentions' and e['target_id']=='citta'}
        self.assertTrue({'dhp','ud'} <= citta_books)

    def test_cross_segment_and_wrong_parent_rejected(self):
        e=next(x for x in self.graph['edges'] if x['sutta_ref']=='ud1.1#s01' and x['source_id']=='ud1.1#s01')
        wrong_parent={**e,'target_id':'ud1.2'}
        splice={**e,'evidence_quote_sinhala':self.receipt['ud1.1#s02']['sinhala']}
        self.assertEqual(list(verify(self.index,self.nodes,[wrong_parent])[2]),['chapter_membership_mismatch'])
        self.assertEqual(list(verify(self.index,self.nodes,[splice])[2]),['bilingual_verbatim_receipt_mismatch'])

    def test_epithets_are_not_blanket_synonyms(self):
        self.assertTrue(contextual_epithet(self.receipt['dhp21'],'nibbana'))
        self.assertTrue(contextual_epithet(self.receipt['dhp114'],'nibbana'))
        self.assertTrue(contextual_epithet(self.receipt['dhp126'],'arahant'))
        self.assertFalse(contextual_epithet(self.receipt['dhp89'],'arahant'))
        self.assertFalse(contextual_epithet({**self.receipt['dhp21'],'sinhala':'Other'},'nibbana'))

if __name__=='__main__':
    unittest.main()
