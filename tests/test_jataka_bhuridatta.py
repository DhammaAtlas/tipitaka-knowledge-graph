"""Exact first complete story from the pinned second Mahānipāta file."""
import json, unittest
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_jataka import build_jataka_maha_bhuridatta
class BhuridattaTest(unittest.TestCase):
    def setUp(self):
        self.raw=(ROOT/'data/raw/kn-jat-22-6.json').read_bytes()
    def test_scope(self):
        result=build_jataka_maha_bhuridatta(self.raw)
        rows=result['segments'];book=json.loads(self.raw)
        self.assertEqual((len(rows),result['gatha_rows'],result['range_receipts'],result['editorial_labels_excluded']),(199,199,0,8))
        self.assertEqual((rows[0]['id'],rows[-1]['id']),('jat224.6#s5084','jat224.6#s5282'))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-jat-22-6/0-1','kn-jat-22-6/20-5'))
        self.assertEqual([r['native_verse_number'] for r in rows],list(range(5084,5283)))
        for r in rows:
            p,i=r['source_page'],r['source_entry']
            self.assertNotIn('source_entries',r)
            self.assertEqual(r['pali'],book['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
    def test_reject_changes(self):
        for p,i,lane,value in ((0,0,'sinh','Wrong'),(0,1,'pali','5085. Wrong'),(1,2,'pali','Wrong marker'),(11,4,'pali','Wrong metadata'),(13,1,'sinh','Wrong label'),(20,5,'sinh','5283. Wrong'),(20,6,'pali','Wrong closing'),(20,7,'sinh','Wrong next story')):
            book=json.loads(self.raw);book['pages'][p][lane]['entries'][i]['text']=value
            with self.assertRaises(ValueError):build_jataka_maha_bhuridatta(json.dumps(book))
        book=json.loads(self.raw);book['pages'][12]['sinh']['entries'].pop()
        with self.assertRaises(ValueError):build_jataka_maha_bhuridatta(json.dumps(book))

    def test_verified_corpus_scope(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        b=report['collections']['jat-22-6']
        self.assertEqual(b['receipt_count'],199)
        self.assertEqual(b['mention_telemetry']['canonical_targets_scanned'],179)
        self.assertEqual(b['mention_telemetry']['canonical_record_target_pairs'],179*199)
        rows={r['id']:r for r in build_jataka_maha_bhuridatta(self.raw)['segments']}
        claims=[e for e in graph['edges'] if e['sutta_ref'] in rows and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(len(claims),9)
        for e in claims:
            self.assertEqual(e['status'],'verified')
            self.assertEqual(e['evidence_quote_pali'],rows[e['sutta_ref']]['pali'])
            self.assertEqual(e['evidence_quote_sinhala'],rows[e['sutta_ref']]['sinhala'])
            self.assertTrue(e['editorial_conditions'])
        self.assertFalse({e['sutta_ref'] for e in claims} & {f'jat224.6#s{v}' for v in (5206,5226,5241,5244,5237,5238,5239,5256,5259,5261)})
        self.assertEqual(b['lexical_mentions'],30)
