import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_eight import build_theragatha_eight

class AtthakanipataTest(unittest.TestCase):
    def test_coverage_and_boundary(self):
        s=build_theragatha_eight(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in s['suttas']],[f'thag8.{i}' for i in range(1,4)])
        self.assertEqual([r['native_verse_number'] for r in s['segments'] if r['type']=='gatha'],list(range(494,518)))
        self.assertEqual([x['english'] for x in s['suttas']],[f'Theragāthā 8.{i}' for i in range(1,4)])
        self.assertEqual(s['segments'][-1]['bjt_anchor'],'kn-thag/72-9')
        self.assertEqual(s['documented_crosswalk_starts'],3)
    def test_wrong_sinhala_number_is_rejected(self):
        b=json.loads(read_raw('kn-thag.json'));b['pages'][70]['sinh']['entries'][2]['text']='495. swapped'
        with self.assertRaisesRegex(ValueError,'Numbered Aṭṭhakanipāta verse mismatch'):
            build_theragatha_eight(json.dumps(b).encode(),read_raw('anchors.tsv'))
