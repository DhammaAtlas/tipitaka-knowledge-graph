"""Four contiguous native source windows, immutable prior v179, exact 1:N range."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index,read_raw
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint
NEW_PACKS={'nc-6','nc-7','nc-8','nc-9'}
NEW_KEYS={'culaniddesa_upasiva','culaniddesa_nanda','culaniddesa_hemaka','culaniddesa_todeyya'}
NEW_PREFIX=('nc7.','nc8.','nc9.','nc10.')
def is_new_ref(ref):return ref.startswith(NEW_PREFIX)
def is_new_node(ref):return is_new_ref(ref) or ref in {'nc7-vagga-1','nc8-vagga-1','nc9-vagga-1','nc10-vagga-1'}
def prior_graph(g):
 # First project the independent exact v181 additions, then keep the original v180 projection and expected digest.
 from test_culaniddesa_second_batch import prior_graph as before_second_batch
 g=before_second_batch(g)
 return {**g,'nodes':[n for n in g['nodes'] if not is_new_node(n['id'])],'edges':[e for e in g['edges'] if not is_new_ref(e['sutta_ref'])],'anchors':{k:v for k,v in g['anchors'].items() if not is_new_ref(k)},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not is_new_ref(k)},'collections':{k:v for k,v in g['collections'].items() if k not in NEW_PACKS}}
def prior_held(h):
 from test_culaniddesa_second_batch import prior_held as before_second_batch
 return [e for e in before_second_batch(h) if not is_new_ref(e['sutta_ref'])]
def prior_index(i):
 from test_culaniddesa_second_batch import prior_index as before_second_batch
 return {k:v for k,v in before_second_batch(i).items() if k not in NEW_KEYS}
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class ParayanaBatchTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.index=json.loads((ROOT/'data/processed/verses.json').read_text());cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text());cls.held=json.loads((ROOT/'graph/needs_review.json').read_text());cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
 def test_prior_exact(self):
  self.assertEqual(digest(prior_graph(self.graph)),'888c65f507dfc096ba5d6edbb1ac5a9c7e35cece6b54d990433a8fc1eb60237b')
  self.assertEqual(digest(prior_held(self.held)),'f3baab12c2eeb0d6c51a2ec549f00e5351a0278f04a956a3cc97d6d9c7e7f4b3')
  self.assertEqual(digest(prior_index(self.index)),'ff8998feaf9150eae3fb49a72d5e2ae67b0d3957ea1995aaf8764b50ef9f59c8')
 def test_native_exact_all_new(self):
  raw=json.loads(read_raw('kn-nc-5.json'));rows=receipt_index(self.index);nc=[r for k,r in rows.items() if is_new_ref(k)]
  self.assertEqual(len(nc),151)
  self.assertEqual(Counter(r['id'].split('.')[0] for r in nc),{'nc7':47,'nc8':58,'nc9':24,'nc10':22})
  for r in nc:
   if 'source_entries' in r:
    for lane,key in [('pali','pali'),('sinhala','sinh')]:
     self.assertEqual(r[lane],'\n'.join(raw['pages'][c['page_idx']][key]['entries'][c['entry_idx']]['text'] for c in r['source_entries'][lane]))
   else:
    self.assertEqual(r['pali'],raw['pages'][r['source_page']]['pali']['entries'][r['source_entry']]['text'])
    self.assertEqual(r['sinhala'],raw['pages'][r['source_page']]['sinh']['entries'][r['source_entry']]['text'])
  ranges=[r for r in nc if 'source_entries' in r];self.assertEqual(len(ranges),1);r=ranges[0]
  self.assertEqual(r['id'],'nc8.5#s01');self.assertEqual((len(r['source_entries']['pali']),len(r['source_entries']['sinhala'])),(2,1));self.assertEqual(r['bjt_anchor_end'],'kn-nc-5/30-2')
 def test_scoped_semantic_and_telemetry(self):
  rows=receipt_index(self.index)
  expected={k:v for p in NEW_PACKS for k,v in FINGERPRINT_RULES[p].items()}
  actual={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges'] if is_new_ref(e['sutta_ref']) and e['relation_type'] not in ('mentions','part_of')}
  self.assertEqual(set(actual),set(expected))
  for k,e in actual.items():
   self.assertEqual(expected[k][1],fingerprint(rows[k[0]]));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertNotIn((k[0],k[2],k[1],k[3]),actual)
  for p in NEW_PACKS:self.assertGreaterEqual(len(FINGERPRINT_RULES[p]),8);self.assertEqual(self.report['collections'][p]['mention_telemetry']['canonical_targets_scanned'],281)
