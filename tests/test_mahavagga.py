"""Exact source alignment of the third Sutta Nipāta chapter."""
from pathlib import Path
from hashlib import sha256
from unittest import TestCase
import json, sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_mahavagga import build_mahavagga
from verify_graph import trusted_index

class SnpMahavaggaTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bytes=(ROOT/'data/raw/kn-snp-3.json').read_bytes()
        cls.raw=json.loads(cls.bytes)
        cls.tsv=(ROOT/'data/raw/anchors.tsv').read_bytes()
        cls.parsed=trusted_index()['mahavagga_snp']

    def test_exact_native_bilingual_rows_and_boundaries(self):
        self.assertEqual(sha256(self.bytes).hexdigest(),'e69163f02c61805625282b9fd3efb9a7c83aed70ae93eee787f2c7ba5e64618c')
        r=self.parsed
        self.assertEqual((len(r['suttas']),len(r['segments']),r['gatha_rows'],r['prose_rows'],r['summary_rows_excluded'],r['range_receipts']),(12,459,363,96,2,0))
        self.assertEqual([x['id'] for x in r['suttas']],[f'snp3.{n}' for n in range(1,13)])
        self.assertEqual([x['native_verse_number'] for x in r['segments'] if 'native_verse_number' in x],list(range(407,770)))
        for x in r['segments']:
            self.assertNotIn('source_entries',x)
            page=self.raw['pages'][x['source_page']]
            self.assertEqual(x['pali'], page['pali']['entries'][x['source_entry']]['text'])
            self.assertEqual(x['sinhala'], page['sinh']['entries'][x['source_entry']]['text'])
        self.assertEqual(r['segments'][-1]['id'],'snp3.12#s64')
        self.assertEqual(r['segments'][-1]['type'],'paragraph')
        n=next(x for x in r['segments'] if x['id']=='snp3.11#s05')
        self.assertEqual((n['bjt_anchor'],n['native_verse_number']),('kn-snp-3/46-0',686))

    def test_native_not_cst_and_nonmatching_row_rejection(self):
        self.assertEqual(len(self.parsed['documented_crosswalk_rows']),4)
        self.assertEqual({x['upstream_unit'] for x in self.parsed['rejected_crosswalk_rows']},{'Snp 3.3','Snp 3.4','Snp 3.10'})
        self.assertEqual(self.parsed['suttas'][-1]['anchor_origin'],'native_bjt_sutta_heading')
        bad=json.loads(self.bytes)
        bad['pages'][46]['sinh']['entries'][0]['text']=bad['pages'][46]['sinh']['entries'][1]['text']
        with self.assertRaisesRegex(ValueError,'numbered bilingual'):
            build_mahavagga(json.dumps(bad,ensure_ascii=False).encode(),self.tsv)
