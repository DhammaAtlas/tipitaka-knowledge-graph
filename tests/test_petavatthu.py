"""Exact BJT opening scope and fail-closed reconstruction."""
import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_petavatthu import build_petavatthu_uraga, build_petavatthu_ubbari, build_petavatthu_cula, build_petavatthu_maha

class PetavatthuTests(unittest.TestCase):
    def setUp(self):
        path=Path(__file__).resolve().parents[1]/'data/raw/kn-pv.json'
        if not path.is_file(): self.skipTest('Pinned Petavatthu BJT not fetched')
        self.raw=path.read_bytes()

    def test_native_scope_and_translation_punctuation(self):
        out=build_petavatthu_uraga(self.raw,None)
        self.assertEqual((len(out['suttas']),len(out['segments']),out['editorial_labels_excluded']),(12,94,27))
        self.assertEqual([x['native_verse_number'] for x in out['segments']],list(range(1,95)))
        self.assertEqual((out['segments'][0]['id'],out['segments'][-1]['id']),('pv1.1#s01','pv1.12#s10'))
        self.assertEqual((out['segments'][0]['bjt_anchor'],out['segments'][-1]['bjt_anchor']),('kn-pv/0-5','kn-pv/9-9'))
        self.assertTrue(out['segments'][53]['sinhala'].startswith('54 '))

    def test_reject_translation_mismatch_and_false_note(self):
        for p,l,i,value in ((5,'sinh',11,'55 X'),(0,'pali',10,'Apparent inserted wording')):
            book=json.loads(self.raw)
            book['pages'][p][l]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_petavatthu_uraga(json.dumps(book),None)

    def test_ubbari_numbered_layout_and_ranges(self):
        out=build_petavatthu_ubbari(self.raw,None)
        self.assertEqual((len(out['suttas']),len(out['segments']),out['range_receipts']),(13,282,12))
        numbers=[n for r in out['segments'] for n in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)]
        self.assertEqual(numbers,list(range(95,392)))
        self.assertEqual(sum(r['type']=='paragraph' for r in out['segments']),3)
        row=next(x for x in out['segments'] if x['native_verse_number']==355)
        self.assertEqual((row['native_verse_end'],row['bjt_anchor'],row['bjt_anchor_end']),(358,'kn-pv/34-0','kn-pv/34-3'))
        self.assertEqual(len(row['source_entries']['sinhala']),1)

    def test_ubbari_rejects_range_drift(self):
        for p,l,i,value in ((12,'sinh',5,'added translation'),(17,'pali',2,'999 wrong'),(25,'pali',8,'wrong marker')):
            book=json.loads(self.raw)
            book['pages'][p][l]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_petavatthu_ubbari(json.dumps(book),None)

    def test_cula_covers_each_number_with_no_repeated_translation(self):
        out=build_petavatthu_cula(self.raw,None)
        self.assertEqual((len(out['suttas']),len(out['segments']),out['range_receipts']),(10,130,4))
        records=out['segments']
        numbers=[i for r in records for i in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)]
        self.assertEqual(numbers,list(range(392,526)))
        self.assertEqual((records[0]['id'],records[-1]['id']),('pv3.1#s01','pv3.10#s10'))
        self.assertEqual([(r['native_verse_number'],r['native_verse_end']) for r in records if 'native_verse_end' in r],
                         [(424,425),(428,429),(464,465),(477,478)])
        for r in records:
            if 'native_verse_end' in r:
                self.assertEqual({lane:len(coords) for lane,coords in r['source_entries'].items()},
                                 {'pali':2,'sinhala':1})

    def test_cula_rejects_shifted_boundary_and_range(self):
        for p,l,i,value in ((37,'pali',0,'2. Wrong'),(39,'sinh',10,'extra translation'),(42,'pali',4,'wrong marker'),(48,'pali',13,'526. wrong')):
            book=json.loads(self.raw)
            book['pages'][p][l]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_petavatthu_cula(json.dumps(book),None)

    def test_maha_complete_numbered_bilingual_chapter(self):
        out=build_petavatthu_maha(self.raw,None)
        self.assertEqual((len(out['suttas']),len(out['segments']),out['range_receipts'],out['recitation_markers_excluded']),
                         (16,298,0,1))
        r=out['segments']
        self.assertEqual([x['native_verse_number'] for x in r],list(range(526,824)))
        self.assertEqual((r[0]['id'],r[0]['bjt_anchor'],r[-1]['id'],r[-1]['bjt_anchor']),
                         ('pv4.1#s01','kn-pv/49-2','pv4.16#s09','kn-pv/79-12'))
        self.assertTrue(all('source_entries' not in x for x in r))

    def test_maha_rejects_unpaired_rows_or_shifted_source(self):
        for p,l,i,value in ((49,'sinh',2,'527. Bad'),(65,'sinh',9,'unexpected cue'),
                            (79,'pali',12,'824. Bad'),(79,'sinh',17,'')):
            book=json.loads(self.raw)
            book['pages'][p][l]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_petavatthu_maha(json.dumps(book),None)
