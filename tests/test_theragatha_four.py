import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_four import build_theragatha_four

class CatukkanipataTest(unittest.TestCase):
    def test_exact_bilingual_coverage(self):
        section=build_theragatha_four(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in section['suttas']],[f'thag4.{i}' for i in range(1,13)])
        verses=[r for r in section['segments'] if r['type']=='gatha']
        self.assertEqual([v for r in verses for v in range(r['native_verse_number'],r.get('native_verse_end', r['native_verse_number'])+1)],list(range(267,315)))
        self.assertEqual(section['segments'][-1]['bjt_anchor'],'kn-thag/50-5')
        ranges=[r for r in verses if 'source_entries' in r]
        self.assertEqual([(r['id'],r['bjt_anchor'],r['bjt_anchor_end']) for r in ranges],[('thag4.8#s01','kn-thag/48-8','kn-thag/48-9')])
        self.assertEqual(len(ranges[0]['source_entries']['sinhala']),1)
    def test_tampered_range_fails_closed(self):
        book=json.loads(read_raw('kn-thag.json'))
        book['pages'][48]['sinh']['entries'][9]['text']='Unexpected second translation'
        with self.assertRaisesRegex(ValueError,'Printed Rāhula range mismatch'):
            build_theragatha_four(json.dumps(book).encode(),read_raw('anchors.tsv'))
