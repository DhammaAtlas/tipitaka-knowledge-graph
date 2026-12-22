import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_cariyapitaka import build_cariyapitaka
from source_ranges import verify_source_ranges

class CariyapitakaTest(unittest.TestCase):
    def setUp(self):
        raw=ROOT/'data/raw/kn-cp.json'
        if not raw.is_file():self.skipTest('Pinned Cariyāpiṭaka source not fetched')
        self.raw=raw.read_bytes()
    def test_story_boundaries_native_numbering_and_asymmetric_receipt(self):
        book=json.loads(self.raw); data=build_cariyapitaka(self.raw,None)
        rows={r['id']:r for r in data['segments']}
        self.assertEqual((len(data['chapters']),len(data['suttas']),len(rows)),(3,35,350))
        self.assertEqual(rows['cp1.1#s01']['bjt_anchor'],'kn-cp/0-4')
        self.assertEqual(rows['cp3.15#s362']['bjt_anchor'],'kn-cp/37-5')
        self.assertNotIn('cp1.3#s22',rows)
        self.assertNotIn('cp3.15#s372',rows)
        ranges=[r for r in rows.values() if 'source_entries' in r]
        self.assertEqual([r['native_verse_number'] for r in ranges],[21,25,128,185,262])
        for r in ranges:
            self.assertEqual([len(r['source_entries'][l]) for l in ['pali','sinhala']],[2,1])
        verify_source_ranges(book,rows.values())
    def test_never_accepts_a_repeated_or_changed_shared_translation(self):
        for p,i,t in [(2,3,'22. invented continuation'),(17,10,'185-187. wrong range')]:
            book=json.loads(self.raw)
            book['pages'][p]['sinh']['entries'][i]['text']=t
            with self.assertRaises(ValueError):
                build_cariyapitaka(json.dumps(book),None)
