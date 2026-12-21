import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_vimanavatthu import build_vimanavatthu_opening, build_vimanavatthu_cittalata
from source_ranges import verify_source_ranges

RAW=Path(__file__).resolve().parents[1]/'data/raw/kn-vv.json'
@unittest.skipUnless(RAW.is_file(),'Pinned Vimānavatthu fixture not fetched')
class VimanavatthuTests(unittest.TestCase):
    def test_exact_pithavagga_inventory_and_asymmetry(self):
        data=RAW.read_bytes()
        res=build_vimanavatthu_opening(data,b'')
        rows={r['id']:r for r in res['segments']}
        self.assertEqual((len(res['suttas']),len(rows),res['range_receipts']),(17,154,1))
        self.assertEqual(rows['vv1.5#s01']['native_verse_end'],32)
        self.assertNotIn('source_entries',rows['vv1.5#s01'])
        r=rows['vv1.15#s06']
        self.assertEqual((r['bjt_anchor'],r['bjt_anchor_end']),('kn-vv/13-1','kn-vv/13-2'))
        self.assertEqual([len(r['source_entries'][x]) for x in ('pali','sinhala')],[2,1])
        verify_source_ranges(json.loads(data),list(rows.values()))
        self.assertEqual(rows['vv1.17#s07']['bjt_anchor'],'kn-vv/16-0')
    def test_never_swallow_a_nonempty_second_sinhala_row(self):
        source=json.loads(RAW.read_bytes())
        source['pages'][13]['sinh']['entries'][2]['text']='Unexpected translation'
        with self.assertRaisesRegex(ValueError,'129–130'):
            build_vimanavatthu_opening(json.dumps(source),b'')

    def test_cittalata_preserves_triple_row_range_and_exact_boundary(self):
        raw=RAW.read_bytes()
        result=build_vimanavatthu_cittalata(raw,None)
        rows={r['id']:r for r in result['segments']}
        self.assertEqual((len(result['suttas']),len(rows),result['range_receipts']),(11,115,11))
        self.assertEqual(rows['vv2.1#s06']['native_verse_end'],162)
        self.assertNotIn('source_entries',rows['vv2.1#s06'])
        triple=rows['vv2.1#s08']
        self.assertEqual((triple['bjt_anchor'],triple['bjt_anchor_end']),('kn-vv/17-9','kn-vv/17-11'))
        self.assertEqual([len(triple['source_entries'][x]) for x in ('pali','sinhala')],[3,1])
        self.assertEqual(rows['vv2.3#s01']['native_verse_end'],184)
        self.assertEqual(rows['vv2.11#s07']['native_verse_number'],282)
        verify_source_ranges(json.loads(raw),list(rows.values()))

    def test_cittalata_rejects_new_translation_in_continuation(self):
        source=json.loads(RAW.read_bytes())
        source['pages'][17]['sinh']['entries'][10]['text']='Unexpected translation'
        with self.assertRaisesRegex(ValueError,'continuation'):
            build_vimanavatthu_cittalata(json.dumps(source),None)
