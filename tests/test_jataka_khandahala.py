"""Strict fifth Mahānipāta story boundary and verbatim pairs."""
import json,unittest
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_jataka import build_jataka_maha_khandahala

class KhandahalaTest(unittest.TestCase):
    def setUp(self):
        self.raw=(Path(__file__).resolve().parents[1]/'data/raw/kn-jat-22.json').read_bytes()

    def test_khandahala_paired_scope(self):
        result=build_jataka_maha_khandahala(self.raw)
        rows=result['segments'];book=json.loads(self.raw)
        self.assertEqual((len(rows),result['gatha_rows'],result['range_receipts']),(170,170,0))
        self.assertEqual((rows[0]['id'],rows[-1]['id']),('jat223.5#s4914','jat223.5#s5083'))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-jat-22/57-1','kn-jat-22/72-9'))
        self.assertEqual([r['native_verse_number'] for r in rows],list(range(4914,5084)))
        for row in rows:
            p,i=row['source_page'],row['source_entry']
            self.assertNotIn('source_entries',row)
            self.assertEqual(row['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
            self.assertEqual(row['pali'],book['pages'][p]['pali']['entries'][i]['text'])

    def test_rejects_changed_numbers_and_boundary(self):
        for p,i,lane,value in ((56,7,'pali','Wrong previous close'),(57,0,'sinh','Wrong story'),(57,1,'sinh','4915. Wrong'),(72,9,'pali','5084. Wrong'),(72,10,'pali','Wrong closing')):
            j=json.loads(self.raw);j['pages'][p][lane]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_jataka_maha_khandahala(json.dumps(j))
        j=json.loads(self.raw);j['pages'][60]['sinh']['entries'].pop()
        with self.assertRaises(ValueError):build_jataka_maha_khandahala(json.dumps(j))

    def test_khandahala_graph_scope_and_lexical_review(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text())
        graph=json.loads((root/'graph/verified_graph.json').read_text())
        b=report['collections']['jat-22-5']
        self.assertEqual(b['receipt_count'],170)
        self.assertEqual(b['mention_telemetry']['canonical_targets_scanned'],143)
        self.assertEqual(b['mention_telemetry']['canonical_record_target_pairs'],143*170)
        self.assertEqual(b['lexical_mentions'],30)
        self.assertEqual(b['semantic']['edges_with_receipts'],10)
        rows={r['id']:r for r in build_jataka_maha_khandahala(self.raw)['segments']}
        claims=[e for e in graph['edges'] if e['sutta_ref'] in rows and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(len(claims),10)
        for e in claims:
            self.assertEqual(e['status'],'verified')
            self.assertEqual(e['evidence_quote_pali'],rows[e['sutta_ref']]['pali'])
            self.assertEqual(e['evidence_quote_sinhala'],rows[e['sutta_ref']]['sinhala'])
            self.assertTrue(e['editorial_conditions'])
        refs={e['sutta_ref'] for e in claims}
        self.assertFalse(refs & {f'jat223.5#s{v}' for v in (4916,4931,4934,4936,4939,4947,4962,5060,5061,5072)})
        triples={(e['sutta_ref'],e['source_id'],e['relation_type'],e['target_id']) for e in claims}
        self.assertIn(('jat223.5#s4933','dana','conditions','good_destiny'),triples)
        self.assertIn(('jat223.5#s5074','akusala','hinders','good_destiny'),triples)
        mentions={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        for v in (4914,4994,4995,4996,4997,4998,4999,5000,5016):self.assertNotIn((f'jat223.5#s{v}','flower'),mentions)
        self.assertNotIn(('jat223.5#s4915','dhamma'),mentions)
