"""Mahānāradakassapa pinned source bounds, range alignment, fail-closed evidence."""
import json,unittest
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_jataka import build_jataka_maha_mahanarada
from source_ranges import verify_source_ranges

class MahānāradakassapaTest(unittest.TestCase):
    def setUp(self):
        self.raw=(Path(__file__).resolve().parents[1]/'data/raw/kn-jat-22-6.json').read_bytes()

    def test_mahanarada_range_and_native_scope(self):
        result=build_jataka_maha_mahanarada(self.raw)
        rows=result['segments'];book=json.loads(self.raw)
        self.assertEqual((len(rows),result['gatha_rows'],result['range_receipts'],result['editorial_labels_excluded']),(191,193,2,0))
        self.assertEqual((rows[0]['id'],rows[-1]['id']),('jat225.7#s5283','jat225.7#s5475'))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-jat-22-6/20-8','kn-jat-22-6/38-7'))
        actual=[(r['source_page'],r['source_entry'],r['native_verse_number']) for r in rows if 'source_entries' in r]
        self.assertEqual(actual,[(20,10,5285),(35,7,5448)])
        self.assertEqual([n for r in rows for n in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)],list(range(5283,5476)))
        for row in rows:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
            expect=book['pages'][p]['pali']['entries'][i]['text']
            if 'source_entries' in row:
                expect+='\n'+book['pages'][p]['pali']['entries'][i+1]['text']
                self.assertEqual(row['bjt_anchor_end'],f'kn-jat-22-6/{p}-{i+1}')
                self.assertEqual((len(row['source_entries']['pali']),len(row['source_entries']['sinhala'])),(2,1))
            self.assertEqual(row['pali'],expect)
        verify_source_ranges(book,rows)

    def test_rejects_wrong_nums_ranges_and_markers(self):
        for p,i,lane,value in ((20,6,'pali','Wrong previous close'),(20,7,'sinh','Wrong story'),(20,11,'sinh','5286. Wrong'),(35,7,'sinh','5448. Wrong'),(38,8,'pali','Wrong closing'),(39,0,'sinh','Wrong next')):
            j=json.loads(self.raw);j['pages'][p][lane]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_jataka_maha_mahanarada(json.dumps(j))

    def test_verified_mahanarada_claims_and_lexical_quarantine(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text())
        graph=json.loads((root/'graph/verified_graph.json').read_text())
        bucket=report['collections']['jat-22-7']
        self.assertEqual(bucket['receipt_count'],191)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],179)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],179*191)
        self.assertEqual(bucket['lexical_mentions'],95)
        self.assertEqual(bucket['needs_review_edges'],190)
        self.assertEqual(bucket['verified_edges'],297)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],10)
        rows={r['id']:r for r in build_jataka_maha_mahanarada(self.raw)['segments']}
        claims=[e for e in graph['edges'] if e['sutta_ref'] in rows and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(len(claims),10)
        for e in claims:
            self.assertEqual(e['status'],'verified')
            self.assertEqual(e['evidence_quote_pali'],rows[e['sutta_ref']]['pali'])
            self.assertEqual(e['evidence_quote_sinhala'],rows[e['sutta_ref']]['sinhala'])
            self.assertTrue(e['editorial_conditions'])
        triples={(e['sutta_ref'],e['source_id'],e['relation_type'],e['target_id']) for e in claims}
        self.assertIn(('jat225.7#s5378','punna','conditions','sukha'),triples)
        self.assertIn(('jat225.7#s5416','appamada','conditions','welfare'),triples)
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        self.assertNotIn(('jat225.7#s5337','kamma'),accepted)
        self.assertNotIn(('jat225.7#s5419','magga'),accepted)
