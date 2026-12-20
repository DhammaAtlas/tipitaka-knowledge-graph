"""Pinned Uragavagga regression: exact pairs, coverage boundaries, no invented links."""
import json
from pathlib import Path
import sys
from unittest import TestCase

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw, record_metadata
from ingest_suttanipata import build_suttanipata
from verify_graph import trusted_index

class SuttaNipataScopeTest(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index=trusted_index()
        cls.sn=cls.index['suttanipata']
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text(encoding='utf-8'))
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text(encoding='utf-8'))

    def test_first_chapter_exact_totals_and_native_anchor(self):
        sn=self.sn
        self.assertEqual([s['id'] for s in sn['suttas']],[f'snp1.{n}' for n in range(1,13)])
        self.assertEqual(len(sn['segments']),262)
        self.assertEqual((sn['gatha_rows'],sn['prose_rows'],sn['summary_rows_excluded']),(223,39,1))
        self.assertEqual(len(sn['documented_crosswalk_rows']),7)
        self.assertEqual({x['upstream_unit'] for x in sn['rejected_crosswalk_rows']},
                         {'Snp 1.4','Snp 1.6','Snp 1.7','Snp 1.10'})
        self.assertEqual([x['native_verse_number'] for x in sn['segments'] if 'native_verse_number' in x],list(range(1,224)))
        self.assertEqual((sn['segments'][0]['id'],sn['segments'][0]['bjt_anchor']),('snp1.1#s01','kn-snp/0-6'))
        self.assertEqual((sn['segments'][-1]['id'],sn['segments'][-1]['bjt_anchor']),('snp1.12#s15','kn-snp/32-6'))

    def test_punctuation_exception_is_pinned_to_one_pair(self):
        raw=json.loads(read_raw('kn-snp.json'))
        original=raw['pages'][12]['sinh']['entries'][1]
        self.assertTrue(original['text'].startswith('82 '))
        original['text']='81 '+original['text'][3:]
        with self.assertRaisesRegex(ValueError,'verse numbering differs'):
            build_suttanipata(json.dumps(raw,ensure_ascii=False).encode(),read_raw('anchors.tsv'))

    def test_scoped_lexical_hits_and_reviewed_semantic_claim(self):
        refs=record_metadata(self.index)
        g=self.graph
        receipt=refs['snp1.8#s08']
        self.assertEqual((receipt['bjt_anchor'],receipt['native_verse_number']),('kn-snp/22-2',150))
        sn_edges=[e for e in g['edges'] if refs[e['sutta_ref']]['collection']=='snp']
        self.assertEqual(sum(e['relation_type']=='part_of' for e in sn_edges),274)
        self.assertTrue(any(e['target_id']=='metta' and e['sutta_ref']=='snp1.8#s08' and e['relation_type']=='mentions' for e in sn_edges))
        semantics=[x for x in sn_edges if x['relation_type'] not in {'part_of','mentions'}]
        self.assertGreater(len(semantics),1)
        fact=next(e for e in semantics if (e['sutta_ref'],e['source_id'],e['target_id'])==('snp1.8#s08','metta','avera'))
        self.assertEqual((fact['source_id'],fact['target_id'],fact['relation_type'],fact['sutta_ref']),
                         ('metta','avera','described_as','snp1.8#s08'))
        self.assertEqual(fact['evidence_gate'],'reviewed_bilingual_fingerprint')
        self.assertIn('අවෙරං',fact['evidence_quote_pali'])
        self.assertIn('අවෛර වූ',fact['evidence_quote_sinhala'])
        self.assertIn('boundless',fact['editorial_conditions'][0])
