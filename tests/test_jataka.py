import json,unittest
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from ingest_jataka import build_jataka
from ingest_bjt import read_raw
class JatakaTest(unittest.TestCase):
    def test_ekaka_uses_trailing_bjt_headings_and_native_numbers(self):
        source=read_raw('kn-jat.json')
        x=build_jataka(source)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(15,150,150))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1,151)))
        self.assertEqual(x['segments'][0]['bjt_anchor'],'kn-jat/0-7')
        self.assertEqual(x['suttas'][0]['heading_anchor'],'kn-jat/0-8')
        self.assertEqual(x['segments'][-1]['bjt_anchor'],'kn-jat/29-6')
    def test_reject_wrong_translation_and_trailing_heading(self):
        for page,entry,text in ((0,7,'2. wrong'),(0,8,'2. wrong')):
            b=json.loads(read_raw('kn-jat.json'));b['pages'][page]['sinh']['entries'][entry]['text']=text
            with self.assertRaises(ValueError):build_jataka(json.dumps(b,ensure_ascii=False).encode())
