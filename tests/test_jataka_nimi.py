"""Nimi pinned source bounds, range alignment, fail-closed evidence."""
import json,unittest
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_jataka import build_jataka_maha_nimi
from source_ranges import verify_source_ranges

class NimiTest(unittest.TestCase):
    def setUp(self):
        self.raw=(Path(__file__).resolve().parents[1]/'data/raw/kn-jat-22.json').read_bytes()

    def test_nimi_range_and_native_scope(self):
        result=build_jataka_maha_nimi(self.raw)
        rows=result['segments'];book=json.loads(self.raw)
        self.assertEqual((len(rows),result['gatha_rows'],result['range_receipts'],result['editorial_labels_excluded']),(165,171,6,2))
        self.assertEqual((rows[0]['id'],rows[-1]['id']),('jat222.4#s4743','jat222.4#s4913'))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-jat-22/38-8','kn-jat-22/56-6'))
        actual=[(r['source_page'],r['source_entry'],r['native_verse_number']) for r in rows if 'source_entries' in r]
        self.assertEqual(actual,[(40,0,4757),(51,1,4850),(51,9,4858),(52,5,4867),(53,3,4876),(53,10,4883)])
        self.assertEqual([n for r in rows for n in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)],list(range(4743,4914)))
        for row in rows:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
            expect=book['pages'][p]['pali']['entries'][i]['text']
            if 'source_entries' in row:
                expect+='\n'+book['pages'][p]['pali']['entries'][i+1]['text']
                self.assertEqual(row['bjt_anchor_end'],f'kn-jat-22/{p}-{i+1}')
                self.assertEqual((len(row['source_entries']['pali']),len(row['source_entries']['sinhala'])),(2,1))
            self.assertEqual(row['pali'],expect)
        verify_source_ranges(book,rows)

    def test_rejects_wrong_nums_ranges_and_markers(self):
        for p,i,lane,value in ((38,7,'sinh','Wrong story'),(40,1,'sinh','4758. Wrong'),(51,9,'sinh','4858. Wrong'),(48,7,'pali','Wrong marker'),(54,4,'sinh','Wrong marker'),(56,7,'pali','Wrong closing'),(57,0,'sinh','Wrong next')):
            j=json.loads(self.raw);j['pages'][p][lane]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_jataka_maha_nimi(json.dumps(j))

    def test_verified_nimi_claims_and_lexical_quarantine(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text())
        graph=json.loads((root/'graph/verified_graph.json').read_text())
        bucket=report['collections']['jat-22-4']
        self.assertEqual(bucket['receipt_count'],165)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],167)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],167*165)
        self.assertEqual(bucket['lexical_mentions'],127)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],14)
        rows={r['id']:r for r in build_jataka_maha_nimi(self.raw)['segments']}
        claims=[e for e in graph['edges'] if e['sutta_ref'] in rows and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(len(claims),14)
        for e in claims:
            self.assertEqual(e['status'],'verified')
            self.assertEqual(e['evidence_quote_pali'],rows[e['sutta_ref']]['pali'])
            self.assertEqual(e['evidence_quote_sinhala'],rows[e['sutta_ref']]['sinhala'])
            self.assertTrue(e['editorial_conditions'])
        triples={(e['sutta_ref'],e['source_id'],e['relation_type'],e['target_id']) for e in claims}
        self.assertIn(('jat222.4#s4850','sila','conditions','gladness'),triples)
        self.assertIn(('jat222.4#s4763','practising_dhamma','leads_to','nibbana'),triples)
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        self.assertNotIn(('jat222.4#s4762','jati'),accepted)
        self.assertNotIn(('jat222.4#s4772','magga'),accepted)
