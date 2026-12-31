"""Exact Hemaka and Todeyya native BJT row-map regression tests."""
import hashlib
import json
import sys
import unittest
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT if (ROOT/'data/raw/kn-nc-5.json').is_file() else ROOT.parents[1]/'v179-recover/code'
sys.path.insert(0,str(BASE/'scripts'))
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_culaniddesa_hemaka import build_culaniddesa_hemaka
from ingest_culaniddesa_todeyya import build_culaniddesa_todeyya
from reviewed_semantics import fingerprint

CASES=[
    (build_culaniddesa_hemaka,24,[6,5,7,6],36,41,'nc9.1#s01','nc9.4#s06','kn-nc-5/36-2','kn-nc-5/41-3',[(36,0,'pali'),(39,0,'sinh'),(41,4,'pali'),(42,0,'sinh')]),
    (build_culaniddesa_todeyya,22,[5,5,5,7],42,46,'nc10.1#s01','nc10.4#s07','kn-nc-5/42-2','kn-nc-5/46-3',[(42,0,'pali'),(43,0,'sinh'),(46,4,'pali'),(47,0,'sinh')]),
]
class HemakaTodeyyaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw=(BASE/'data/raw/kn-nc-5.json').read_bytes()
        cls.book=json.loads(cls.raw)
    def test_exact_boundary_and_all_pairs(self):
        for fn,total,sizes,start,end,first,last,anchor1,anchor2,_ in CASES:
            with self.subTest(fn=fn.__name__):
                result=fn(self.raw,None); rows=result['segments']
                self.assertEqual(len(rows),total)
                self.assertEqual([s['segment_count'] for s in result['suttas']],sizes)
                self.assertEqual(Counter(r['passage_role'] for r in rows),{'root_verse':4,'exposition':total-4})
                self.assertEqual((rows[0]['id'],rows[-1]['id']),(first,last))
                self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),(anchor1,anchor2))
                self.assertEqual(result['range_receipts'],0)
                for r in rows:
                    p,i=r['source_page'],r['source_entry']; self.assertTrue(start<=p<=end)
                    self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text'])
                    self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
                    self.assertNotIn('source_entries',r)
                if start==36:
                    continuation=next(r for r in rows if r['source_page']==39 and r['source_entry']==0)
                    self.assertEqual(continuation['passage_role'],'exposition');self.assertEqual(continuation['id'],'nc9.3#s04')
    def test_exact_row_witness_rejects_any_drift(self):
        for fn,_,_,_,_,_,_,_,_,mutations in CASES:
            for p,i,lane in mutations:
                with self.subTest(fn=fn.__name__,p=p,i=i,lane=lane):
                    b=json.loads(self.raw);b['pages'][p][lane]['entries'][i]['text']+='x'
                    with self.assertRaisesRegex(ValueError,'alignment'):fn(json.dumps(b),None)
    def test_reviewed_semantic_fingerprints(self):
        from extract_graph import CANONICAL_TERMS
        # Candidate staging uses the quote-free isolated TSV; integrated repository
        # uses its authoritative reviewed rule TSV. No graph mutation here.
        path=(ROOT/'semantic_rules.tsv') if (ROOT/'semantic_rules.tsv').is_file() else ROOT/'graph/suttanipata_semantic_rules.tsv'
        rows={r['id']:r for f,*_ in CASES for r in f(self.raw,None)['segments']}
        rules=[]
        for line in path.read_text().splitlines():
            fields=line.split('\t')
            if len(fields)==6 and fields[0] in rows:
                ref,a,b,rel,scope,digest=fields;self.assertIn(a,CANONICAL_TERMS);self.assertIn(b,CANONICAL_TERMS)
                self.assertTrue(scope);self.assertNotEqual(a,b);self.assertEqual(fingerprint(rows[ref]),digest);rules.append((ref,a,b,rel))
        self.assertEqual(len(rules),len(set(rules)));self.assertEqual(len(rules),19)
        self.assertFalse(any((r,b,a,rel) in rules for r,a,b,rel in rules))
if __name__=='__main__':unittest.main()
