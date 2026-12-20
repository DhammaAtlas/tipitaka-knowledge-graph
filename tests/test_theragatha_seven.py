import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_seven import build_theragatha_seven

class SattakanipataTest(unittest.TestCase):
    def test_coverage_and_boundary(self):
        s=build_theragatha_seven(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in s['suttas']],[f'thag7.{i}' for i in range(1,6)])
        self.assertEqual([r['native_verse_number'] for r in s['segments'] if r['type']=='gatha'],list(range(459,494)))
        self.assertEqual(s['segments'][-1]['bjt_anchor'],'kn-thag/69-3')
        self.assertEqual(s['documented_crosswalk_starts'],5)
    def test_wrong_sinhala_number_is_rejected(self):
        b=json.loads(read_raw('kn-thag.json'));b['pages'][66]['sinh']['entries'][2]['text']='460. swapped'
        with self.assertRaisesRegex(ValueError,'Numbered Sattakanipāta verse mismatch'):
            build_theragatha_seven(json.dumps(b).encode(),read_raw('anchors.tsv'))
