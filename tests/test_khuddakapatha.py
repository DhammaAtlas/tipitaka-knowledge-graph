from pathlib import Path
import json, sys, unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_khuddakapatha import build_khuddakapatha
from source_ranges import verify_source_ranges

class KhuddakapathaTests(unittest.TestCase):
    def setUp(self):
        self.raw=read_raw('kn-khp.json')
        self.tsv=read_raw('anchors.tsv')

    def test_native_coverage_and_range(self):
        s=build_khuddakapatha(self.raw,self.tsv)
        self.assertEqual([x['id'] for x in s['suttas']],[f'khp{i}' for i in range(1,10)])
        self.assertEqual((len(s['segments']),s['gatha_rows'],s['prose_rows'],s['range_receipts']),(96,67,31,1))
        self.assertEqual(s['documented_crosswalk_rows'],[])
        self.assertEqual(s['editorial_labels_excluded'],2)
        r=next(x for x in s['segments'] if x.get('native_verse_end'))
        self.assertEqual((r['id'],r['native_verse_number'],r['native_verse_end'],r['bjt_anchor'],r['bjt_anchor_end']),('khp7#s03',3,5,'kn-khp/6-8','kn-khp/6-10'))
        verify_source_ranges(json.loads(self.raw),s['segments'])

    def test_unreviewed_alignment_fails_closed(self):
        b=json.loads(self.raw)
        b['pages'][6]['sinh']['entries'][9]['text']='4. new translation'
        with self.assertRaisesRegex(ValueError,'range rows disagree'):
            build_khuddakapatha(json.dumps(b).encode(),self.tsv)
