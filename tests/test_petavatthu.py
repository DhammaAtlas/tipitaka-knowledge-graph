"""Exact BJT opening scope and fail-closed reconstruction."""
import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_petavatthu import build_petavatthu_uraga, build_petavatthu_ubbari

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
