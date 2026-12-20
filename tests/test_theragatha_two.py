import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_two import build_theragatha_two
from source_ranges import verify_source_ranges

class DukanipataTest(unittest.TestCase):
    def test_exact_completeness_and_alignment(self):
        source=read_raw('kn-thag.json')
        s=build_theragatha_two(source,read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in s['suttas']],[f'thag2.{n}' for n in range(1,50)])
        verses=[x for x in s['segments'] if x['type']=='gatha']
        self.assertEqual([n for r in verses for n in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)],list(range(121,219)))
        self.assertEqual(s['segments'][-1]['bjt_anchor'],'kn-thag/39-13')
        range_row=next(r for r in verses if r['id']=='thag2.15#s01')
        self.assertEqual((range_row['bjt_anchor'],range_row['bjt_anchor_end']),('kn-thag/29-1','kn-thag/29-2'))
        self.assertEqual([len(range_row['source_entries'][l]) for l in ('pali','sinhala')],[2,1])
        verify_source_ranges(json.loads(source),s['segments'])
    def test_synthetic_split_is_rejected(self):
        source=json.loads(read_raw('kn-thag.json'))
        source['pages'][29]['sinh']['entries'][2]['text']='150. invented split'
        with self.assertRaisesRegex(ValueError,'Sabbamitta range'):
            build_theragatha_two(json.dumps(source).encode(),read_raw('anchors.tsv'))
