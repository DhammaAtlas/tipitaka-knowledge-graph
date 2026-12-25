"""Verify both Therīgāthā opening chapter boundaries and every alignment."""
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_therigatha import build_therigatha_opening

class TherigathaOpeningTests(unittest.TestCase):
    def test_native_numbering_boundaries_and_attributions(self):
        raw=read_raw('kn-thig.json')
        book=build_therigatha_opening(raw,b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows)),(2,28,66))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(1,39)))
        self.assertEqual([rows[k]['bjt_anchor'] for k in [0,36,65]],['kn-thig/0-5','kn-thig/4-2','kn-thig/6-13'])
        self.assertEqual(book['documented_crosswalk_starts'],0)

    def test_misalignment_fails_closed(self):
        book=json.loads(read_raw('kn-thig.json'))
        a=book['pages'][6]['sinh']['entries']
        a[11]['text'],a[12]['text']=a[12]['text'],a[11]['text']
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_opening(json.dumps(book).encode(),b'')

    def test_full_lexicon_and_non_padded_claims(self):
        book=json.loads((ROOT/'graph/verification_report.json').read_text())['collections']['thig']
        self.assertEqual(book['mention_telemetry']['canonical_targets_scanned'],155)
        self.assertEqual(book['semantic']['distinct_directed_triples'],10)

class TherigathaThreeFourTests(unittest.TestCase):
    def test_contents_and_disjoint_native_coordinates(self):
        from ingest_therigatha import build_therigatha_three_four
        raw=read_raw('kn-thig.json')
        book=build_therigatha_three_four(raw,b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows)),(2,9,37))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(39,67)))
        self.assertEqual([rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']],['kn-thig/7-2','kn-thig/10-6'])
        self.assertEqual({r['bjt_anchor'] for r in rows}&{r['bjt_anchor'] for r in build_therigatha_opening(raw,b'')['segments']},set())
        self.assertEqual(book['range_receipts'],0)

    def test_mismatched_translation_and_end_boundary_are_rejected(self):
        from ingest_therigatha import build_therigatha_three_four
        book=json.loads(read_raw('kn-thig.json'))
        right=book['pages'][10]['sinh']['entries']
        right[4]['text']=right[5]['text']
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_three_four(json.dumps(book).encode(),b'')
        book['pages'][11]['pali']['entries'][0]['text']='6. unexpected'
        with self.assertRaisesRegex(ValueError,'Unexpected Therīgāthā end boundary'):
            build_therigatha_three_four(json.dumps(book).encode(),b'')

    def test_report_uses_full_canonical_inventory_and_distinct_links(self):
        book=json.loads((ROOT/'graph/verification_report.json').read_text())['collections']['thig-3-4']
        self.assertEqual(book['mention_telemetry']['canonical_targets_scanned'],155)
        self.assertEqual(book['semantic']['distinct_directed_triples'],8)

class TherigathaFiveTests(unittest.TestCase):
    def test_chapter_pairing_and_exact_boundaries(self):
        from ingest_therigatha import build_therigatha_five
        book=build_therigatha_five(read_raw('kn-thig.json'),b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows)),(1,12,72))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(67,127)))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-thig/11-2','kn-thig/16-14'))
        altered=json.loads(read_raw('kn-thig.json'))
        altered['pages'][16]['sinh']['entries'][13]['text']='125. wrong row'
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_five(json.dumps(altered).encode(),b'')

class TherigathaSixTests(unittest.TestCase):
    def test_chapter_uses_one_sinhala_paragraph_for_170_and_171(self):
        from ingest_therigatha import build_therigatha_six
        from source_ranges import verify_source_ranges
        raw=read_raw('kn-thig.json')
        book=build_therigatha_six(raw,b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']), len(book['suttas']),len(rows),book['gatha_rows'],book['range_receipts']),(1,8,55,48,1))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],[n for n in range(127,175) if n!=171])
        merged=next(r for r in rows if 'source_entries' in r)
        self.assertEqual((merged['id'],merged['bjt_anchor'],merged['bjt_anchor_end']),('thig104.8#s02','kn-thig/20-11','kn-thig/20-12'))
        self.assertEqual([len(merged['source_entries'][l]) for l in ('pali','sinhala')],[2,1])
        altered=json.loads(raw)
        verify_source_ranges(altered,rows)
        altered['pages'][20]['sinh']['entries'][12]['text']='171. unexpected translation'
        with self.assertRaisesRegex(ValueError,'170–171 alignment'):
            build_therigatha_six(json.dumps(altered).encode(),b'')

class TherigathaSevenTests(unittest.TestCase):
    def test_exact_extent_and_continuation_across_pages(self):
        from ingest_therigatha import build_therigatha_seven
        raw=read_raw('kn-thig.json')
        book=build_therigatha_seven(raw,b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows),book['range_receipts']),(1,3,24,0))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(175,196)))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-thig/21-2','kn-thig/22-13'))
        altered=json.loads(raw)
        altered['pages'][22]['sinh']['entries'][0]['text']='185. wrong alignment'
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_seven(json.dumps(altered).encode(),b'')

class TherigathaEightElevenTests(unittest.TestCase):
    def test_native_numbering_gap_and_extent(self):
        from ingest_therigatha import build_therigatha_eight_eleven
        raw=read_raw('kn-thig.json')
        book=build_therigatha_eight_eleven(raw,b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows),book['range_receipts']),(9,13,337,2))
        self.assertEqual([s['heading_anchor'] for s in book['suttas']],['kn-thig/23-11','kn-thig/24-12','kn-thig/25-14','kn-thig/26-15','kn-thig/28-7','kn-thig/30-10','kn-thig/32-9','kn-thig/34-4','kn-thig/36-3','kn-thig/38-7','kn-thig/41-12','kn-thig/46-10','kn-thig/54-2'])
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],[n for n in range(196,522) if n not in (248,310)])
        self.assertEqual((rows[0]['bjt_anchor'],rows[30]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-thig/23-2','kn-thig/25-13','kn-thig/54-1'))
        altered=json.loads(raw)
        altered['pages'][25]['sinh']['entries'][0]['text']='10. unexpected chapter'
        with self.assertRaisesRegex(ValueError,'Unexpected Therīgāthā end boundary'):
            build_therigatha_eight_eleven(json.dumps(altered).encode(),b'')

    def test_reviewed_continuation_preserves_old_route_and_exact_two_row_condition(self):
        from ingest_therigatha import build_therigatha_eight_eleven
        from source_ranges import verify_source_ranges
        raw=read_raw('kn-thig.json')
        rows=build_therigatha_eight_eleven(raw,b'')['segments']
        book=json.loads(raw)
        r=next(r for r in rows if r['id']=='thig106.5#s12')
        self.assertEqual((r['bjt_anchor'],r['bjt_anchor_end']),('kn-thig/28-1','kn-thig/28-2'))
        self.assertEqual([len(r['source_entries'][l]) for l in ('pali','sinhala')],[2,2])
        verify_source_ranges(book, rows)
        book['pages'][28]['sinh']['entries'][2]['text']='249. wrong translation'
        with self.assertRaisesRegex(ValueError,'247–248 alignment'):
            build_therigatha_eight_eleven(json.dumps(book).encode(),b'')

    def test_twenty_verse_chapter_heterogeneous_lengths_and_capa_range(self):
        from ingest_therigatha import build_therigatha_eight_eleven
        from source_ranges import verify_source_ranges
        raw=read_raw('kn-thig.json')
        section=build_therigatha_eight_eleven(raw,b'')
        self.assertEqual([s['segment_count'] for s in section['suttas'][5:10]],[20,21,21,26,29])
        rows=section['segments']
        self.assertEqual((rows[60]['id'],rows[60]['bjt_anchor']),('thig106.6#s01','kn-thig/29-2'))
        r=next(r for r in rows if r['id']=='thig106.8#s19')
        self.assertEqual((r['bjt_anchor'],r['bjt_anchor_end']),('kn-thig/34-0','kn-thig/34-1'))
        self.assertEqual([len(r['source_entries'][l]) for l in ('pali','sinhala')],[2,1])
        book=json.loads(raw)
        verify_source_ranges(book,rows)
        book['pages'][34]['sinh']['entries'][1]['text']='310. unexpected'
        with self.assertRaisesRegex(ValueError,'309–310 alignment'):
            build_therigatha_eight_eleven(json.dumps(book).encode(),b'')

    def test_thirty_verse_chapter_contains_its_34_native_verses(self):
        from ingest_therigatha import build_therigatha_eight_eleven
        raw=read_raw('kn-thig.json')
        section=build_therigatha_eight_eleven(raw,b'')
        rows=section['segments'][177:212]
        self.assertEqual(next(s['segment_count'] for s in section['suttas'] if s['id']=='thig106.11'),35)
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(365,399)))
        self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('thig106.11#s01','kn-thig/39-2','kn-thig/41-11'))
        book=json.loads(raw)
        book['pages'][40]['sinh']['entries'][8]['text']='385. wrong source start'
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_eight_eleven(json.dumps(book).encode(),b'')

    def test_forty_verse_chapter_keeps_48_native_verses_and_unnumbered_boundary(self):
        from ingest_therigatha import build_therigatha_eight_eleven
        raw=read_raw('kn-thig.json')
        section=build_therigatha_eight_eleven(raw,b'')
        rows=section['segments'][212:261]
        self.assertEqual(section['suttas'][-2]['segment_count'],49)
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(399,447)))
        self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),
                         ('thig106.12#s01','kn-thig/42-2','thig106.12#s49','kn-thig/46-9'))
        book=json.loads(raw)
        book['pages'][47]['pali']['entries'][0]['text']='40. wrong boundary'
        with self.assertRaisesRegex(ValueError,'Unexpected Therīgāthā end boundary'):
            build_therigatha_eight_eleven(json.dumps(book).encode(),b'')

    def test_mahanipata_ends_with_sumedha_attribution_not_book_tally(self):
        from ingest_therigatha import build_therigatha_eight_eleven
        raw=read_raw('kn-thig.json')
        section=build_therigatha_eight_eleven(raw,b'')
        rows=section['segments'][261:]
        self.assertEqual(section['suttas'][-1]['segment_count'],76)
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(447,522)))
        self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),
                         ('thig106.13#s01','kn-thig/47-2','thig106.13#s76','kn-thig/54-1'))
        book=json.loads(raw)
        book['pages'][54]['sinh']['entries'][-1]['text']='wrong terminal marker'
        with self.assertRaisesRegex(ValueError,'Unexpected Therīgāthā book end'):
            build_therigatha_eight_eleven(json.dumps(book).encode(),b'')
