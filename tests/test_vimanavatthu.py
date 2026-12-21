import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_vimanavatthu import build_vimanavatthu_opening, build_vimanavatthu_cittalata, build_vimanavatthu_paricchattaka, build_vimanavatthu_manjettaka, build_vimanavatthu_maharatha, build_vimanavatthu_payasi, build_vimanavatthu_sunikkhitta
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

    def test_paricchattaka_does_not_expand_abbreviations_or_index_the_editorial_note(self):
        raw=RAW.read_bytes()
        result=build_vimanavatthu_paricchattaka(raw,None)
        rows={r['id']:r for r in result['segments']}
        self.assertEqual((len(result['suttas']),len(rows),result['range_receipts']),(10,144,3))
        self.assertEqual((result['abbreviated_range_receipts'],result['abbreviated_numbered_verse_slots']),(10,270))
        self.assertEqual(result['editorial_expansion_notes_excluded'],1)
        self.assertNotIn('kn-vv/35-0',{r['bjt_anchor'] for r in rows.values()})
        abbreviated=rows['vv3.5#s22']
        self.assertEqual((abbreviated['native_verse_number'],abbreviated['native_verse_end']),(422,609))
        self.assertEqual(abbreviated['anchor_origin'],'native_bjt_abbreviated_range')
        self.assertNotIn('source_entries',abbreviated)
        self.assertEqual(rows['vv3.1#s01']['bjt_anchor_end'],'kn-vv/29-3')
        self.assertEqual(rows['vv3.10#s09']['native_verse_number'],689)
        verify_source_ranges(json.loads(raw),list(rows.values()))

    def test_paricchattaka_rejects_a_fabricated_abbreviation(self):
        book=json.loads(RAW.read_bytes())
        row=book['pages'][36]['pali']['entries'][1]
        row['text']=row['text'].replace('-පෙ-','',1).replace('-පෙ-','')
        with self.assertRaisesRegex(ValueError,'abbreviated range'):
            build_vimanavatthu_paricchattaka(json.dumps(book),None)

    def test_manjettaka_reads_all_numbered_rows_verbatim_and_excludes_recitation_marker(self):
        raw=RAW.read_bytes()
        source=json.loads(raw)
        result=build_vimanavatthu_manjettaka(raw,None)
        self.assertEqual((len(result['suttas']),result['gatha_rows'],result['prose_rows'],
                          result['range_receipts'],result['paired_number_ranges'],
                          result['recitation_markers_excluded']),(12,168,0,0,0,1))
        rows=result['segments']
        self.assertEqual([r['native_verse_number'] for r in rows],list(range(690,858)))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-vv/44-2','kn-vv/59-9'))
        self.assertNotIn('kn-vv/50-7',{r['bjt_anchor'] for r in rows})
        for row in rows:
            page=source['pages'][row['source_page']]
            self.assertNotIn('source_entries',row)
            for key,lane in [('pali','pali'),('sinhala','sinh')]:
                self.assertEqual(row[key],page[lane]['entries'][row['source_entry']]['text'])
        verify_source_ranges(source,rows)

    def test_manjettaka_rejects_tampered_recitation_marker_and_number(self):
        book=json.loads(RAW.read_bytes())
        book['pages'][50]['sinh']['entries'][7]['level']=2
        with self.assertRaisesRegex(ValueError,'recitation marker'):
            build_vimanavatthu_manjettaka(json.dumps(book),None)
        book=json.loads(RAW.read_bytes())
        book['pages'][44]['sinh']['entries'][2]['text']='689. wrong'
        with self.assertRaisesRegex(ValueError,'Sinhala verse numbering'):
            build_vimanavatthu_manjettaka(json.dumps(book),None)

    def test_maharatha_preserves_asymmetric_numbered_range_and_excludes_colophon(self):
        raw=RAW.read_bytes()
        book=json.loads(raw)
        result=build_vimanavatthu_maharatha(raw,None)
        rows={r['id']:r for r in result['segments']}
        self.assertEqual((len(result['suttas']),len(rows),result['range_receipts']),(14,190,1))
        self.assertEqual(rows['vv5.1#s01']['native_verse_number'],858)
        self.assertEqual(rows['vv5.14#s32']['native_verse_number'],1048)
        self.assertEqual([n for r in rows.values() for n in range(r['native_verse_number'],
                          r.get('native_verse_end',r['native_verse_number'])+1)],list(range(858,1049)))
        shared=rows['vv5.14#s27']
        self.assertEqual((shared['bjt_anchor'],shared['bjt_anchor_end']),('kn-vv/79-6','kn-vv/79-7'))
        self.assertEqual((shared['native_verse_number'],shared['native_verse_end']),(1042,1043))
        self.assertEqual(list(map(len,(shared['source_entries']['pali'],shared['source_entries']['sinhala']))),[2,1])
        self.assertEqual(shared['pali'],'\n'.join(x['text'] for x in book['pages'][79]['pali']['entries'][6:8]))
        self.assertEqual(shared['sinhala'],book['pages'][79]['sinh']['entries'][6]['text'])
        self.assertFalse({f'kn-vv/80-{i}' for i in range(5,9)} & {r['bjt_anchor'] for r in rows.values()})
        verify_source_ranges(book,list(rows.values()))

    def test_maharatha_rejects_a_second_sinhala_paragraph_in_the_numbered_range(self):
        book=json.loads(RAW.read_bytes())
        book['pages'][79]['sinh']['entries'][7]['text']='unexpected translation'
        with self.assertRaisesRegex(ValueError,'continuation'):
            build_vimanavatthu_maharatha(json.dumps(book),None)


    def test_payasi_keeps_all_pairs_and_omits_tally(self):
        raw=RAW.read_bytes()
        book=json.loads(raw)
        result=build_vimanavatthu_payasi(raw,None)
        rows=result['segments']
        self.assertEqual((len(result['suttas']),len(rows),result['range_receipts']),(10,66,0))
        self.assertEqual([r['native_verse_number'] for r in rows],list(range(1049,1115)))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-vv/81-2','kn-vv/88-6'))
        for r in rows:
            page=book['pages'][r['source_page']]
            self.assertNotIn('source_entries',r)
            self.assertEqual(r['pali'],page['pali']['entries'][r['source_entry']]['text'])
            self.assertEqual(r['sinhala'],page['sinh']['entries'][r['source_entry']]['text'])
        verify_source_ranges(book,rows)
        book['pages'][89]['sinh']['entries'][0]['text']='8. wrong'
        with self.assertRaisesRegex(ValueError,'boundary'):
            build_vimanavatthu_payasi(json.dumps(book),None)


    def test_sunikkhitta_includes_the_final_verse_and_four_ranges_but_not_the_colophon(self):
        raw=RAW.read_bytes()
        book=json.loads(raw)
        result=build_vimanavatthu_sunikkhitta(raw,None)
        rows=result['segments']
        self.assertEqual((len(result['suttas']),len(rows),result['range_receipts']),(11,173,4))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-vv/89-2','kn-vv/108-3'))
        self.assertEqual([r['native_verse_number'] for r in rows if 'source_entries' in r],[1137,1174,1176,1187])
        self.assertEqual([n for r in rows for n in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)],list(range(1115,1292)))
        verify_source_ranges(book,rows)
        book['pages'][108]['sinh']['entries'][9]['text']='other'
        with self.assertRaisesRegex(ValueError,'end of book'):
            build_vimanavatthu_sunikkhitta(json.dumps(book),None)
