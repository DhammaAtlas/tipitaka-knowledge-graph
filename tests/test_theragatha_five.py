import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_five import build_theragatha_five

class PancakanipataTest(unittest.TestCase):
    def test_printed_numbering_provenance_and_role(self):
        r=build_theragatha_five(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual(len(r['suttas']),12)
        self.assertEqual([x['native_verse_number'] for x in r['segments'] if x['type']=='gatha'],list(range(315,375)))
        h=r['suttas'][2]
        self.assertEqual((h['bjt_anchor'],h['anchor_origin']),('kn-thag/52-1','native_bjt_fallback'))
        self.assertEqual(r['segments'][17]['bjt_anchor'],'kn-thag/52-6')
        self.assertEqual(r['segments'][17]['type'],'paragraph')
        self.assertEqual(r['segments'][-1]['bjt_anchor'],'kn-thag/57-2')
    def test_rejects_misnumbering_at_the_pinned_punctuation_exception(self):
        book=json.loads(read_raw('kn-thag.json'))
        book['pages'][56]['sinh']['entries'][9]['text']='371 incorrect'
        with self.assertRaisesRegex(ValueError,'Numbered Pañcakanipāta verse mismatch'):
            build_theragatha_five(json.dumps(book).encode(),read_raw('anchors.tsv'))
