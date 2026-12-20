from pathlib import Path
import json,sys,unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_parayanavagga import build_parayanavagga
from source_ranges import verify_source_ranges

class ParayanavaggaTests(unittest.TestCase):
    def setUp(self):
        self.raw=read_raw('kn-snp-5.json')
        self.tsv=read_raw('anchors.tsv')

    def test_exact_ranges_and_boundaries(self):
        book=json.loads(self.raw)
        result=build_parayanavagga(self.raw,self.tsv)
        self.assertEqual(len(result['suttas']),19)
        self.assertEqual(len(result['segments']),171)
        self.assertEqual(len(result['documented_crosswalk_rows']),18)
        self.assertEqual(result['rejected_crosswalk_rows'],[dict(upstream_unit='Snp 5.18',anchor='kn-snp-5/20-1')])
        self.assertEqual(result['suttas'][17]['bjt_anchor'],'kn-snp-5/20-3')
        ranges=[r for r in result['segments'] if 'native_verse_end' in r]
        self.assertEqual([(x['native_verse_number'],x['native_verse_end']) for x in ranges],[(1010,1012),(1141,1142),(1143,1144),(1145,1146)])
        covered=[n for row in result['segments'] if 'native_verse_number' in row for n in range(row['native_verse_number'],row.get('native_verse_end',row['native_verse_number'])+1)]
        self.assertEqual(covered,list(range(980,1155)))
        verify_source_ranges(book,result['segments'])

    def test_singleton_instead_of_range_fails_closed(self):
        book=json.loads(self.raw)
        book['pages'][2]['sinh']['entries'][8]['text']='1010. not a range'
        with self.assertRaisesRegex(ValueError,'Printed Sinhala range differs'):
            build_parayanavagga(json.dumps(book).encode(),self.tsv)
