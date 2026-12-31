"""Exact bilingual chapter boundaries and Nanda asymmetric receipt replay."""
import hashlib,json,os,sys,unittest
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_culaniddesa_upasiva import build_culaniddesa_upasiva
from ingest_culaniddesa_nanda import build_culaniddesa_nanda
from source_ranges import verify_source_ranges,source_anchors
class NativePairTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.raw=Path(os.environ.get('BJT_NC_SOURCE',ROOT/'data/raw/kn-nc-5.json')).read_bytes()
    assert hashlib.sha256(cls.raw).hexdigest()=='9cae167ad18924c2b3805269dc0e97f30c01f43c4a4800cb8d52e6a79e13bd01'
    cls.book=json.loads(cls.raw)
    cls.up=build_culaniddesa_upasiva(cls.raw,None)
    cls.na=build_culaniddesa_nanda(cls.raw,None)
 def test_upasiva_coverage(self):
    rows=self.up['segments'];self.assertEqual(len(rows),47);self.assertEqual([s['segment_count'] for s in self.up['suttas']],[8,7,6,6,4,5,5,6])
    self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc-5/13-2','kn-nc-5/23-4'))
    self.assertEqual(Counter(r['passage_role'] for r in rows),{'root_verse':8,'quoted_verse':1,'exposition':38})
    self.assertTrue(any(r['source_page']==15 and r['source_entry']==0 and r['type']=='unindented' for r in rows))
    self.assertEqual(self.up['range_receipts'],0)
 def test_nanda_coverage(self):
    rows=self.na['segments'];self.assertEqual(len(rows),58);self.assertEqual([s['segment_count'] for s in self.na['suttas']],[5,9,8,7,9,10,10])
    self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc-5/24-2','kn-nc-5/35-4'))
    self.assertEqual(Counter(r['passage_role'] for r in rows),{'root_verse':7,'quoted_verse':4,'exposition':47})
    self.assertEqual([(s['id'],s['native_section_label']) for s in self.na['suttas']][4:],[('nc8.5','5-6'),('nc8.6','7'),('nc8.7','8')])
    self.assertEqual(self.na['range_receipts'],1)
 def test_exhaustive_receipt_replay(self):
    for b in (self.up,self.na):
      rows=b['segments'];verify_source_ranges(self.book,rows)
      seen={lane:set() for lane in ('pali','sinhala')}
      for r in rows:
        p,i=r['source_page'],r['source_entry']
        for lane,bjt_lane in (('pali','pali'),('sinhala','sinh')):
          locs=[(x['page_idx'],x['entry_idx']) for x in r['source_entries'][lane]] if 'source_entries' in r else [(p,i)]
          self.assertFalse(seen[lane].intersection(locs));seen[lane].update(locs)
          self.assertEqual(r[lane],'\n'.join(self.book['pages'][p0][bjt_lane]['entries'][i0]['text'] for p0,i0 in locs))
    r=next(r for r in self.na['segments'] if 'source_entries' in r)
    self.assertEqual(r['id'],'nc8.5#s01');self.assertEqual(r['bjt_anchor_end'],'kn-nc-5/30-2')
    self.assertEqual(source_anchors(r),{'pali':'kn-nc-5/30-1','sinhala':'kn-nc-5/30-1'})
    self.assertEqual(r['source_entries'],{'pali':[{'page_idx':30,'entry_idx':1},{'page_idx':30,'entry_idx':2}],'sinhala':[{'page_idx':30,'entry_idx':1}]})
    self.assertFalse(self.book['pages'][30]['sinh']['entries'][2]['text'].strip())
 def test_fail_closed(self):
    for f,positions in ((build_culaniddesa_upasiva,[(13,0,'pali'),(15,0,'sinh'),(23,5,'sinh'),(24,0,'pali')]),(build_culaniddesa_nanda,[(24,0,'pali'),(30,0,'sinh'),(30,2,'sinh'),(35,7,'pali'),(36,0,'sinh')])):
      for p,i,lane in positions:
        b=json.loads(self.raw);b['pages'][p][lane]['entries'][i]['text']+='x'
        with self.assertRaisesRegex(ValueError,'alignment'):f(json.dumps(b),None)
