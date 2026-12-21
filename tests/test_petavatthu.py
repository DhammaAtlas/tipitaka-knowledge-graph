"""Exact BJT opening scope and fail-closed reconstruction."""
import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_petavatthu import build_petavatthu_uraga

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
