"""Pinned BJT opening coverage and fail-closed bilingual alignment."""
import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))

from ingest_buddhavamsa import build_buddhavamsa_opening, build_buddhavamsa_first_three
from source_ranges import verify_source_ranges


class BuddhavamsaTests(unittest.TestCase):
    def setUp(self):
        path=Path(__file__).resolve().parents[1]/'data/raw/kn-bv.json'
        if not path.is_file():
            self.skipTest('Pinned Buddhavaṃsa source not fetched')
        self.raw=path.read_bytes()

    def test_native_receipts_and_merged_verse(self):
        out=build_buddhavamsa_opening(self.raw,None)
        rows={r['id']:r for r in out['segments']}
        self.assertEqual(len(rows),267)
        self.assertEqual([r['segment_count'] for r in out['suttas']],[81,186])
        self.assertEqual(rows['bv1#s01']['bjt_anchor'],'kn-bv/0-4')
        self.assertEqual(rows['bv1#s81']['bjt_anchor'],'kn-bv/8-4')
        self.assertEqual(rows['bv2#s187']['bjt_anchor'],'kn-bv/25-5')
        self.assertTrue(rows['bv1#s10']['sinhala'].startswith('10 '))
        self.assertTrue(all(r['bjt_anchor']!='kn-bv/1-1' for r in rows.values()))
        self.assertNotIn('bv2#s05',rows)
        merged=rows['bv2#s04']
        self.assertEqual((merged['bjt_anchor'],merged['bjt_anchor_end']),('kn-bv/9-4','kn-bv/9-5'))
        self.assertEqual((merged['native_verse_number'],merged['native_verse_end']),(4,5))
        self.assertEqual([len(merged['source_entries'][k]) for k in ('pali','sinhala')],[2,1])
        verify_source_ranges(json.loads(self.raw),out['segments'])

    def test_rejects_shifted_number_or_unexpected_pali_prose(self):
        for p,l,i,value in ((9,'sinh',4,'4. Missing second stanza'),(2,'sinh',0,'15. Wrong number'),(1,'pali',1,'Unexpected prose')):
            book=json.loads(self.raw)
            book['pages'][p][l]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_buddhavamsa_opening(json.dumps(book),None)

    def test_first_three_range_routes_and_refuses_fabricated_translation(self):
        out=build_buddhavamsa_first_three(self.raw,None)
        self.assertEqual([s['segment_count'] for s in out['suttas']],[31,41,44])
        rows={r['id']:r for r in out['segments']}
        merged=rows['bv3.1#s23']
        self.assertNotIn('bv3.1#s24',rows)
        self.assertEqual((merged['bjt_anchor'],merged['bjt_anchor_end']),('kn-bv/28-0','kn-bv/28-1'))
        self.assertEqual(rows['bv3.3#s44']['bjt_anchor'],'kn-bv/36-11')
        book=json.loads(self.raw)
        verify_source_ranges(book,out['segments'])
        book['pages'][28]['sinh']['entries'][1]['text']='24. fabricated'
        with self.assertRaises(ValueError):
            build_buddhavamsa_first_three(json.dumps(book),None)

    def test_four_to_six_covers_all_native_rows_and_rejects_shift(self):
        from ingest_buddhavamsa import build_buddhavamsa_four_to_six
        out=build_buddhavamsa_four_to_six(self.raw,None)
        rows=out['segments']
        self.assertEqual([s['segment_count'] for s in out['suttas']],[46,41,41])
        self.assertEqual(out['range_receipts'],0)
        self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor']),('bv4.4#s01','kn-bv/37-1'))
        self.assertEqual((rows[-1]['id'],rows[-1]['bjt_anchor']),('bv4.6#s41','kn-bv/48-7'))
        book=json.loads(self.raw)
        verify_source_ranges(book,rows)
        book['pages'][44]['sinh']['entries'][4]['text']='40. wrong number'
        with self.assertRaises(ValueError):
            build_buddhavamsa_four_to_six(json.dumps(book),None)

    def test_seven_to_nine_covers_all_rows_and_rejects_next_heading_shift(self):
        from ingest_buddhavamsa import build_buddhavamsa_seven_to_nine
        out=build_buddhavamsa_seven_to_nine(self.raw,None)
        rows=out['segments']
        self.assertEqual(len(rows),127)
        self.assertEqual([s['segment_count'] for s in out['suttas']],[41,41,45])
        self.assertEqual(out['range_receipts'],0)
        self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor']),('bv7.7#s01','kn-bv/49-1'))
        self.assertEqual((rows[-1]['id'],rows[-1]['bjt_anchor']),('bv7.9#s45','kn-bv/59-11'))
        book=json.loads(self.raw)
        verify_source_ranges(book,rows)
        book['pages'][60]['sinh']['entries'][0]['text']='9. Wrong boundary'
        with self.assertRaises(ValueError):
            build_buddhavamsa_seven_to_nine(json.dumps(book),None)

    def test_ten_to_twelve_covers_all_rows_and_rejects_next_heading_shift(self):
        from ingest_buddhavamsa import build_buddhavamsa_ten_to_twelve
        out=build_buddhavamsa_ten_to_twelve(self.raw,None)
        rows=out['segments']
        self.assertEqual(len(rows),134)
        self.assertEqual([s['segment_count'] for s in out['suttas']],[43,43,48])
        self.assertEqual(out['range_receipts'],0)
        self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor']),('bv10.10#s01','kn-bv/60-1'))
        self.assertEqual((rows[-1]['id'],rows[-1]['bjt_anchor']),('bv10.12#s48','kn-bv/71-12'))
        book=json.loads(self.raw)
        verify_source_ranges(book,rows)
        book['pages'][72]['sinh']['entries'][0]['text']='12. Wrong boundary'
        with self.assertRaises(ValueError):
            build_buddhavamsa_ten_to_twelve(json.dumps(book),None)
    def test_thirteen_to_fifteen_replays_every_native_pair(self):
        from ingest_buddhavamsa import build_buddhavamsa_thirteen_to_fifteen
        result=build_buddhavamsa_thirteen_to_fifteen(self.raw,None)
        rows=result['segments']
        self.assertEqual([s['segment_count'] for s in result['suttas']],[39,38,37])
        self.assertEqual(result['range_receipts'],0)
        self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor']),('bv13.13#s01','kn-bv/72-1'))
        self.assertEqual((rows[-1]['id'],rows[-1]['bjt_anchor']),('bv13.15#s37','kn-bv/80-11'))
        book=json.loads(self.raw)
        for r in rows:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],book['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
        book['pages'][76]['sinh']['entries'][1]['text']='11. Incorrect verse numbering'
        with self.assertRaises(ValueError):
            build_buddhavamsa_thirteen_to_fifteen(json.dumps(book),None)
    def test_sixteen_to_eighteen_keeps_tissa_shared_translation_once(self):
        from ingest_buddhavamsa import build_buddhavamsa_sixteen_to_eighteen
        out=build_buddhavamsa_sixteen_to_eighteen(self.raw,None)
        self.assertEqual([s['segment_count'] for s in out['suttas']],[36,39,37])
        rows={r['id']:r for r in out['segments']}
        self.assertEqual(len(rows),112)
        self.assertEqual(out['range_receipts'],1)
        self.assertNotIn('bv16.17#s02',rows)
        merged=rows['bv16.17#s01']
        self.assertEqual((merged['bjt_anchor'],merged['bjt_anchor_end']),('kn-bv/84-1','kn-bv/84-2'))
        self.assertEqual((merged['native_verse_number'],merged['native_verse_end']),(1,2))
        book=json.loads(self.raw)
        verify_source_ranges(book,rows.values())
        self.assertEqual(merged['pali'],'\n'.join(r['text'] for r in book['pages'][84]['pali']['entries'][1:3]))
        self.assertEqual(merged['sinhala'],book['pages'][84]['sinh']['entries'][1]['text'])
        self.assertEqual(rows['bv16.18#s37']['bjt_anchor'],'kn-bv/90-12')
        book['pages'][84]['sinh']['entries'][2]['text']='Unexpected continuation'
        with self.assertRaises(ValueError):
            build_buddhavamsa_sixteen_to_eighteen(json.dumps(book),None)

    def test_nineteen_to_twenty_one_exact_native_bounds_and_pairing(self):
        from ingest_buddhavamsa import build_buddhavamsa_nineteen_to_twenty_one
        book=json.loads(self.raw)
        out=build_buddhavamsa_nineteen_to_twenty_one(self.raw,None)
        self.assertEqual([s['segment_count'] for s in out['suttas']],[41,40,42])
        self.assertEqual(out['range_receipts'],0)
        self.assertEqual(out['segments'][0]['bjt_anchor'],'kn-bv/91-1')
        self.assertEqual(out['segments'][-1]['bjt_anchor'],'kn-bv/102-9')
        for r in out['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],book['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
        book['pages'][103]['pali']['entries'][0]['text']='23. Unexpected chapter'
        with self.assertRaises(ValueError):
            build_buddhavamsa_nineteen_to_twenty_one(json.dumps(book),None)

    def test_twenty_two_to_twenty_four_exact_pairs_and_gotama_boundary(self):
        from ingest_buddhavamsa import build_buddhavamsa_twenty_two_to_twenty_four
        out=build_buddhavamsa_twenty_two_to_twenty_four(self.raw,None)
        self.assertEqual([s['segment_count'] for s in out['suttas']],[39,41,51])
        self.assertEqual(out['range_receipts'],0)
        self.assertEqual(out['segments'][0]['bjt_anchor'],'kn-bv/103-1')
        self.assertEqual(out['segments'][-1]['bjt_anchor'],'kn-bv/115-4')
        book=json.loads(self.raw)
        for r in out['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],book['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
        book['pages'][116]['sinh']['entries'][0]['text']='26. Wrong next heading'
        with self.assertRaises(ValueError):
            build_buddhavamsa_twenty_two_to_twenty_four(json.dumps(book),None)

    def test_closing_scopes_all_55_pairs_and_excludes_book_colophon(self):
        from ingest_buddhavamsa import build_buddhavamsa_closing
        out=build_buddhavamsa_closing(self.raw,None)
        self.assertEqual([r['segment_count'] for r in out['suttas']],[24,18,13])
        self.assertEqual(out['range_receipts'],0)
        self.assertEqual(out['segments'][-1]['bjt_anchor'],'kn-bv/122-3')
        book=json.loads(self.raw)
        for r in out['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],book['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
        book['pages'][122]['pali']['entries'][5]['text']='Different book colophon'
        with self.assertRaises(ValueError):
            build_buddhavamsa_closing(json.dumps(book),None)
