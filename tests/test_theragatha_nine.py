import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_nine import build_theragatha_nine

class NavakanipataTest(unittest.TestCase):
    def test_coverage_and_boundary(self):
        s=build_theragatha_nine(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in s['suttas']],['thag9.1'])
        self.assertEqual([r['native_verse_number'] for r in s['segments'] if r['type']=='gatha'],list(range(518,527)))
        self.assertEqual(s['suttas'][0]['english'],'Theragāthā 9.1')
        self.assertEqual(s['segments'][-1]['id'],'thag9.1#s10')
        self.assertEqual(s['segments'][-1]['bjt_anchor'],'kn-thag/74-2')
        self.assertEqual(s['documented_crosswalk_starts'],1)
    def test_wrong_sinhala_number_is_rejected(self):
        b=json.loads(read_raw('kn-thag.json'));b['pages'][73]['sinh']['entries'][2]['text']='519. swapped'
        with self.assertRaisesRegex(ValueError,'Numbered Navakanipāta verse mismatch'):
            build_theragatha_nine(json.dumps(b).encode(),read_raw('anchors.tsv'))
