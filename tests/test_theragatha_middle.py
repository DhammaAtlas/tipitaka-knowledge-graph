"""Pinned middle Theragāthā chapter group and its non-1:1 alignment."""
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_middle import build_theragatha_middle
from source_ranges import verify_source_ranges

class TheragathaMiddleTest(unittest.TestCase):
    def test_each_source_boundary_and_distinct_alignments(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        a,b,c=(build_theragatha_middle(raw,tsv,n) for n in (11,12,13))
        self.assertEqual([len(p['segments']) for p in (a,b,c)],[12,24,14])
        self.assertEqual(a['segments'][-1]['type'],'paragraph')
        window=next(r for r in b['segments'] if 'source_entries' in r)
        self.assertEqual((window['id'],window['native_verse_number'],window['native_verse_end']),
                         ('thag12.2#s08',627,629))
        self.assertEqual((window['bjt_anchor'],window['bjt_anchor_end']),('kn-thag-11/2-8','kn-thag-11/2-10'))
        self.assertIn('__check translation here__',window['sinhala'])
        self.assertEqual(window['sinhala'].count('__check translation here__'),1)
        verify_source_ranges(json.loads(raw),b['segments'])
    def test_source_shift_does_not_silently_fall_back(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        b=json.loads(raw);b['pages'][2]['sinh']['entries'][8]['text']=b['pages'][2]['sinh']['entries'][8]['text'].replace('__check translation here__','')
        with self.assertRaisesRegex(ValueError,'marker differs'):
            build_theragatha_middle(json.dumps(b).encode(),tsv,12)
    def test_group_threshold_and_canonical_matching(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        ids=('thag-11','thag-12','thag-13')
        rows=[report['collections'][x] for x in ids]
        self.assertTrue(all(r['mention_telemetry']['canonical_targets_scanned']>=119 for r in rows))
        self.assertGreaterEqual(sum(r['semantic']['edges_with_receipts'] for r in rows),8)
    def test_fourteen_native_numbering_and_crosswalk_gap(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        work=build_theragatha_middle(raw,tsv,14)
        self.assertEqual([r['native_verse_number'] for r in work['segments'] if r['type']=='gatha'],list(range(645,673)))
        self.assertEqual(len(work['segments']),30)
        self.assertEqual(work['documented_crosswalk_starts'],1)
        self.assertEqual(work['suttas'][1]['anchor_origin'],'bjt_heading_fallback')
        self.assertEqual(work['suttas'][1]['bjt_anchor'],'kn-thag-11/6-4')
        self.assertTrue(work['segments'][17]['sinhala'].startswith('661.මිනිස්සු '))
        self.assertEqual(work['segments'][-1]['bjt_anchor'],'kn-thag-11/7-4')

    def test_fourteen_full_lexical_and_semantic_gate(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        pack=report['collections']['thag-14']
        self.assertGreaterEqual(pack['mention_telemetry']['canonical_targets_scanned'],119)
        self.assertEqual(pack['semantic']['edges_with_receipts'],8)

    def test_sixteen_uses_native_identity_not_cst_chapter_numbers(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        work=build_theragatha_middle(raw,tsv,16)
        self.assertEqual(len(work['segments']),34)
        self.assertEqual([r['native_verse_number'] for r in work['segments'] if r['type']=='gatha'],list(range(673,705)))
        self.assertEqual(work['documented_crosswalk_starts'],0)
        self.assertEqual([(r['id'],r['anchor_origin'],r['bjt_anchor']) for r in work['suttas']],
                         [('thag16.1','bjt_heading_fallback','kn-thag-11/8-2'),
                          ('thag16.2','bjt_heading_fallback','kn-thag-11/9-6')])

    def test_sixteen_semantic_conditions_and_full_match_inventory(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        p=report['collections']['thag-16']
        self.assertEqual(p['semantic']['edges_with_receipts'],10)
        self.assertEqual(p['mention_telemetry']['canonical_targets_scanned'],119)

    def test_twenty_transmission_excludes_only_known_unpaired_cues(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        work=build_theragatha_middle(raw,tsv,20)
        self.assertEqual([s['segment_count'] for s in work['suttas']],[22,22,23,26,25,25,25,27,29,30])
        self.assertEqual([r['native_verse_number'] for r in work['segments'] if r['type']=='gatha'],list(range(705,949)))
        self.assertTrue(all(s['anchor_origin']=='bjt_heading_fallback' for s in work['suttas']))
        self.assertEqual(work['documented_crosswalk_starts'],0)
        b=json.loads(raw); b['pages'][20]['sinh']['entries'][7]['text']='unreviewed speaker'
        with self.assertRaisesRegex(ValueError,'speaker cue'):
            build_theragatha_middle(json.dumps(b).encode(),tsv,20)

    def test_twenty_curated_claims_and_full_inventory(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        p=report['collections']['thag-20']
        self.assertEqual(p['semantic']['edges_with_receipts'],11)
        self.assertEqual(p['mention_telemetry']['canonical_targets_scanned'],119)

    def test_thirty_poems_use_bjt_starts_even_with_sparse_alternate_crosswalk(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        work=build_theragatha_middle(raw,tsv,30)
        self.assertEqual([s['segment_count'] for s in work['suttas']],[33,37,40])
        self.assertEqual([r['native_verse_number'] for r in work['segments'] if r['type']=='gatha'],list(range(949,1056)))
        self.assertEqual([s['bjt_anchor'] for s in work['suttas']],['kn-thag-11/30-2','kn-thag-11/32-7','kn-thag-11/35-5'])
        self.assertEqual(work['documented_crosswalk_starts'],0)
        self.assertEqual(work['segments'][-1]['bjt_anchor'],'kn-thag-11/38-2')
        self.assertTrue(all(s['anchor_origin']=='bjt_heading_fallback' for s in work['suttas']))
        b=json.loads(raw)
        b['pages'][35]['sinh']['entries'][5]['text']=b['pages'][35]['sinh']['entries'][5]['text'].replace('1017.','1018.',1)
        with self.assertRaisesRegex(ValueError,'numbered passage mismatch'):
            build_theragatha_middle(json.dumps(b).encode(),tsv,30)

    def test_thirty_curated_claims_and_full_inventory(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        p=report['collections']['thag-30']
        self.assertEqual(p['semantic']['edges_with_receipts'],13)
        self.assertEqual(p['mention_telemetry']['canonical_targets_scanned'],119)

    def test_forty_keeps_transposed_witnesses_in_one_exact_range(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        b=json.loads(raw)
        work=build_theragatha_middle(raw,tsv,40)
        self.assertEqual(len(work['segments']),40)
        self.assertEqual(work['gatha_rows'],40)
        self.assertEqual(work['range_receipts'],1)
        window=work['segments'][16]
        self.assertEqual((window['native_verse_number'],window['native_verse_end']),(1072,1073))
        self.assertEqual((window['bjt_anchor'],window['bjt_anchor_end']),('kn-thag-11/40-5','kn-thag-11/40-6'))
        self.assertLess(window['sinhala'].index('උමාකුසුම්'),window['sinhala'].index('යෝග'))
        verify_source_ranges(b,work['segments'])
        entries=b['pages'][40]['sinh']['entries']
        entries[5]['text'],entries[6]['text']=entries[6]['text'],entries[5]['text']
        with self.assertRaises(ValueError):
            build_theragatha_middle(json.dumps(b).encode(),tsv,40)

    def test_forty_verified_canonical_review(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        p=report['collections']['thag-40']
        self.assertEqual(p['semantic']['edges_with_receipts'],9)
        self.assertEqual(p['mention_telemetry']['canonical_targets_scanned'],119)

    def test_fifty_keeps_all_55_stanzas_and_the_native_punctuation(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        b=json.loads(raw)
        work=build_theragatha_middle(raw,tsv,50)
        self.assertEqual(len(work['segments']),56)
        self.assertEqual([r['native_verse_number'] for r in work['segments'] if r['type']=='gatha'],list(range(1096,1151)))
        self.assertEqual(work['range_receipts'],0)
        self.assertEqual(work['segments'][15]['bjt_anchor'],'kn-thag-11/44-5')
        self.assertTrue(work['segments'][15]['sinhala'].startswith('1111 කවරදා'))
        self.assertEqual(work['segments'][-1]['bjt_anchor'],'kn-thag-11/48-6')
        b['pages'][44]['sinh']['entries'][5]['text']=b['pages'][44]['sinh']['entries'][5]['text'].replace('1111','1112',1)
        with self.assertRaisesRegex(ValueError,'numbered passage mismatch'):
            build_theragatha_middle(json.dumps(b).encode(),tsv,50)

    def test_fifty_verified_canonical_review(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        p=report['collections']['thag-50']
        self.assertEqual(p['semantic']['edges_with_receipts'],12)
        self.assertEqual(p['mention_telemetry']['canonical_targets_scanned'],119)

    def test_sixty_indexes_printed_sequence_not_summary_count(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        work=build_theragatha_middle(raw,tsv,60)
        self.assertEqual(len(work['segments']),70)
        self.assertEqual([r['native_verse_number'] for r in work['segments'] if r['type']=='gatha'],list(range(1151,1220)))
        self.assertEqual(work['segments'][-1]['bjt_anchor'],'kn-thag-11/54-6')
        self.assertEqual(work['range_receipts'],0)
        b=json.loads(raw)
        b['pages'][54]['sinh']['entries'][5]['text']=b['pages'][54]['sinh']['entries'][5]['text'].replace('1219','1220',1)
        with self.assertRaisesRegex(ValueError,'numbered passage mismatch'):
            build_theragatha_middle(json.dumps(b).encode(),tsv,60)

    def test_sixty_uses_full_canonical_lexicon_and_distinct_claims(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        p=report['collections']['thag-60']
        self.assertEqual(p['semantic']['distinct_directed_triples'],10)
        self.assertEqual(p['mention_telemetry']['canonical_targets_scanned'],119)

    def test_great_chapter_indexes_printed_sequence_and_excludes_book_summary(self):
        raw,tsv=read_raw('kn-thag-11.json'),read_raw('anchors.tsv')
        work=build_theragatha_middle(raw,tsv,70)
        self.assertEqual(len(work['segments']),73)
        self.assertEqual([r['native_verse_number'] for r in work['segments'] if r['type']=='gatha'],list(range(1220,1292)))
        self.assertEqual(work['segments'][-1]['bjt_anchor'],'kn-thag-11/61-2')
        self.assertEqual(work['range_receipts'],0)
        b=json.loads(raw)
        b['pages'][61]['pali']['entries'][10]['text']='changed book ending'
        with self.assertRaisesRegex(ValueError,'closing Theragāthā summaries'):
            build_theragatha_middle(json.dumps(b).encode(),tsv,70)

    def test_great_chapter_scans_all_canonical_terms_and_has_distinct_claims(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        book=report['collections']['thag-70']
        self.assertEqual(book['mention_telemetry']['canonical_targets_scanned'],119)
        self.assertEqual(book['semantic']['distinct_directed_triples'],11)
