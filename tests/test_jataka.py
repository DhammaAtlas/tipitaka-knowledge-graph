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

    def test_duka_exact_trailing_headings_and_shared_translation(self):
        from ingest_jataka import build_jataka_duka
        from source_ranges import verify_source_ranges
        source=read_raw('kn-jat.json');b=json.loads(source);x=build_jataka_duka(source)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(10,100,206))
        numbers=[n for r in x['segments'] for n in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)]
        self.assertEqual(numbers,list(range(151,358)))
        self.assertEqual(x['segments'][0]['id'],'jat2.1#s151')
        self.assertEqual(x['segments'][-1]['id'],'jat2.100#s357')
        row=next(r for r in x['segments'] if r['id']=='jat2.49#s249')
        self.assertEqual(row['bjt_anchor'],'kn-jat/45-2')
        self.assertEqual(row['bjt_anchor_end'],'kn-jat/45-3')
        self.assertEqual(row['sinhala'],b['pages'][45]['sinh']['entries'][2]['text'])
        self.assertNotIn('jat2.49#s250',[r['id'] for r in x['segments']])
        verify_source_ranges(b,x['segments'])

    def test_duka_reject_changed_shared_row_and_heading(self):
        from ingest_jataka import build_jataka_duka
        for p,i,text in [(45,2,'249. wrong'),(45,3,'250. wrong'),(48,11,'9. wrong')]:
            b=json.loads(read_raw('kn-jat.json'));b['pages'][p]['sinh']['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_duka(json.dumps(b,ensure_ascii=False).encode())
