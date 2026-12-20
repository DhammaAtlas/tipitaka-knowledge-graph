import copy
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import ingest_bjt as ingest
from extract_graph import extract
from verify_graph import verify, trusted_index

class PilotEvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index=trusted_index()
        cls.nodes,cls.candidates=extract(cls.index)
        ok,_,_=verify(cls.index,cls.nodes,cls.candidates)
        cls.good=next(e for e in ok if e['sutta_ref']=='dhp277' and e['relation_type']=='described_as')
        cls.verses={v['id']:v for v in cls.index['verses']}

    def test_complete_pilot_and_summary_exclusion(self):
        self.assertEqual(len(self.index['verses']),423)
        self.assertEqual(self.index['unnumbered_summary_rows_excluded'],10)
        self.assertEqual([int(v['id'][3:]) for v in self.index['verses'] if v['upstream_range'] is None],list(range(320,334)))

    def bad(self, **change):
        ok,no,_=verify(self.index,self.nodes,[dict(self.good,**change)])
        self.assertFalse(ok)
        self.assertEqual(no[0]['status'],'needs_review')

    def test_chapter_membership_and_fallback(self):
        self.assertEqual(len(self.index['chapters']),26)
        ok,no,_=verify(self.index,self.nodes,self.candidates)
        chapter=[e for e in ok if e['relation_type']=='part_of' and e['sutta_ref'].startswith('dhp')]
        self.assertEqual(len(chapter),423)
        edge=next(e for e in chapter if e['sutta_ref']=='dhp320')
        self.assertEqual(edge['target_id'],'dhp-vagga-23')
        self.assertIsNone(self.verses['dhp320']['upstream_range'])
        self.assertEqual(self.verses['dhp320']['fallback_range'],'Dhp 320-333')
        wrong={**edge,'target_id':'dhp-vagga-22'}
        self.assertEqual(verify(self.index,self.nodes,[wrong])[2]['chapter_membership_mismatch'],1)

    def test_tokenization_and_aliases(self):
        from lexicon import match
        self.assertTrue(match('නිවනට', ('නිවන','නිවන්')))
        self.assertTrue(match('දුක්ඛා’ති', ('දුක්ඛ',)))
        self.assertTrue(match('චිත්තස්ස', ('චිත්ත',)))
        self.assertTrue(match('නිර්‍වාණාධිගම', ('නිර්වාණ',)))
        self.assertFalse(match('අදුක්ඛමසුඛ', ('දුක්ඛ',)))
        self.assertFalse(match('අප්පමාදො', ('පමාද',)))

    def test_semantic_allowlist_and_connected_export(self):
        from extract_graph import GRAPH
        ok,_,_=verify(self.index,self.nodes,self.candidates)
        self.assertTrue({'causes','quells','leads_to','contrasts_with','described_as'} <= {e['relation_type'] for e in ok})
        export=json.loads((GRAPH/'verified_graph.json').read_text(encoding='utf-8'))
        self.assertEqual(export['edges'],ok)
        self.assertEqual({n['id'] for n in export['nodes']},
                         {e[k] for e in ok for k in ('source_id','target_id')})

    def test_v3_directed_rule_and_exact_context(self):
        from reviewed_semantics import V3, fingerprint, summary
        ok,_,_=verify(self.index,self.nodes,self.candidates)
        self.assertGreaterEqual(summary(ok)['distinct_directed_triples'],50)
        row=self.verses['dhp223']
        edge=next(e for e in ok if e['sutta_ref']=='dhp223' and e['relation_type']=='quelled_by' and e['source_id']=='kodha')
        key=('dhp223','kodha','akkodha','quelled_by')
        self.assertEqual(fingerprint(row),V3[key][1])
        reversed_edge={**edge,'source_id':'akkodha','target_id':'kodha'}
        self.assertEqual(verify(self.index,self.nodes,[reversed_edge])[2]['unsupported_relation_or_endpoints'],1)
        forged=copy.deepcopy(self.index)
        forged['verses'][222]['sinhala']+=' [changed]'
        forged_edge={**edge,'evidence_quote_sinhala':forged['verses'][222]['sinhala']}
        self.assertEqual(verify(forged,self.nodes,[forged_edge])[2]['reviewed_bilingual_context_mismatch'],1)

    def test_v3_compounds_and_false_boundaries(self):
        from reviewed_lexicon import sides
        from extract_graph import LEX
        self.assertEqual(sides({'pali':'සබ්බදුක්ඛං','sinhala':'දුඃඛය'},'dukkha',LEX),(True,True))
        self.assertEqual(sides({'pali':'නිහීනකම්මා','sinhala':'කර්‍මය'},'kamma',LEX),(True,True))
        self.assertEqual(sides({'pali':'වසබ්බදුක්ඛංක','sinhala':'දුඃඛය'},'dukkha',LEX),(False,True))
        self.assertEqual(sides({'pali':'හත්ථි','sinhala':'ඇත්තය'},'elephant',LEX),(True,False))
        self.assertEqual(sides({'pali':'සච්ච','sinhala':'සත්පුරුෂ'},'sacca',LEX),(True,False))

    def test_v3_original_cohort_and_counts(self):
        from reviewed_lexicon import diagnostics
        ok,review,_=verify(self.index,self.nodes,self.candidates)
        d=diagnostics(ok,review)
        self.assertEqual(d['baseline_v2_flagged_mentions'],1040)
        self.assertEqual(d['now_verified']+d['still_in_review'],1040)
        self.assertEqual(len(d['top_15_baseline_entities']),15)

    def test_fabrication(self):
        self.bad(evidence_quote_pali='fabricated',status='verified')

    def test_cross_verse_splice(self):
        self.bad(evidence_quote_sinhala=self.verses['dhp278']['sinhala'])

    def test_unknown_reference(self):
        self.bad(sutta_ref='dhp424')

    def test_wrong_target_and_relation(self):
        self.bad(target_id='nibbana')
        self.bad(relation_type='proves')

    def test_wrong_node_type(self):
        fake=copy.deepcopy(self.nodes)
        fake[0]['type']='Fake'
        with self.assertRaises(ValueError):
            verify(self.index,fake,[self.good])

    def test_duplicate_candidate(self):
        ok,no,reasons=verify(self.index,self.nodes,[self.good,self.good])
        self.assertEqual((len(ok),len(no),reasons['duplicate_edge']),(1,1,1))

    def test_duplicate_verse(self):
        b=json.loads(ingest.read_raw('kn-dhp.json'))
        pair=b['pages'][0]
        for side in ('pali','sinh'):
            pair[side]['entries'].append(pair[side]['entries'][6])
        with self.assertRaisesRegex(ValueError,'Duplicate verse'):
            ingest.build_index(json.dumps(b).encode(),ingest.read_raw('anchors.tsv'))

    def test_tampered_raw(self):
        with patch.object(Path,'read_bytes',return_value=b'altered'):
            with self.assertRaisesRegex(ValueError,'SHA-256 mismatch'):
                ingest.read_raw('kn-dhp.json')

    def test_tampered_index(self):
        fake=copy.deepcopy(self.index)
        fake['verses'][0]['pali']='forged'
        with patch.object(Path,'read_text',return_value=json.dumps(fake)):
            with self.assertRaisesRegex(ValueError,'Processed index differs'):
                trusted_index()

    def test_scope_mismatch_is_quarantined(self):
        ok,no,_=verify(self.index,self.nodes,self.candidates)
        self.assertTrue(any(e['sutta_ref']=='dhp279' and e['relation_type']=='described_as' for e in no))
        self.assertFalse(any(e['sutta_ref']=='dhp279' and e['relation_type']=='described_as' for e in ok))

