"""Exact v180 graph/index/quarantine preservation and all four new paired windows."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index,read_raw
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint
from ingest_culaniddesa_kappa import build_culaniddesa_kappa
from ingest_culaniddesa_jatukanni import build_culaniddesa_jatukanni
from ingest_culaniddesa_bhadravudha import build_culaniddesa_bhadravudha
from ingest_culaniddesa_udaya import build_culaniddesa_udaya
from test_culaniddesa_third_batch import prior_graph as before_third_graph,prior_held as before_third_held,prior_index as before_third_index
NEW_PACKS={'nc-10','nc-11','nc-12','nc-13'}
NEW_KEYS={'culaniddesa_kappa','culaniddesa_jatukanni','culaniddesa_bhadravudha','culaniddesa_udaya'}
NEW_PREFIX=('nc11.','nc12.','nc13.','nc14.')
def is_new_ref(ref):return ref.startswith(NEW_PREFIX)
def is_new_node(ref):return is_new_ref(ref) or ref in {'nc11-vagga-1','nc12-vagga-1','nc13-vagga-1','nc14-vagga-1'}
def prior_graph(g):
 g=before_third_graph(g)
 return {**g,'nodes':[n for n in g['nodes'] if not is_new_node(n['id'])],'edges':[e for e in g['edges'] if not is_new_ref(e['sutta_ref'])],'anchors':{k:v for k,v in g['anchors'].items() if not is_new_ref(k)},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not is_new_ref(k)},'collections':{k:v for k,v in g['collections'].items() if k not in NEW_PACKS}}
def prior_held(h):return [e for e in before_third_held(h) if not is_new_ref(e['sutta_ref'])]
def prior_index(i):return {k:v for k,v in before_third_index(i).items() if k not in NEW_KEYS}
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class SecondParayanaBatchTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.index=json.loads((ROOT/'data/processed/verses.json').read_text());cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text());cls.held=json.loads((ROOT/'graph/needs_review.json').read_text());cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
 def test_exact_v180_whole_graph_index_and_quarantine_preserved(self):
  self.assertEqual(digest(prior_graph(self.graph)),'ed8721e85ea3d8698deb2f9f556d91b44f18ac1bf3de1ce7658ff0ce49929bb7')
  self.assertEqual(digest(prior_held(self.held)),'ae5a4bd3945555489b8815aabec18413aab0e75e32f5727226b46027c26cf3e8')
  self.assertEqual(digest(prior_index(self.index)),'6a2e31dc4e6bbfafe1ba03f656a9c3348d1e6a1862b6523c20b2ff8a98ea4f31')
 def test_exact_paired_native_rows_and_scope(self):
  raw=json.loads(read_raw('kn-nc-5.json'));rows=receipt_index(self.index);nc=[r for k,r in rows.items() if is_new_ref(k)]
  self.assertEqual(len(nc),130);self.assertEqual(Counter(r['id'].split('.')[0] for r in nc),{'nc11':27,'nc12':30,'nc13':23,'nc14':50})
  for r in nc:
   self.assertNotIn('source_entries',r)
   self.assertEqual(r['pali'],raw['pages'][r['source_page']]['pali']['entries'][r['source_entry']]['text']);self.assertEqual(r['sinhala'],raw['pages'][r['source_page']]['sinh']['entries'][r['source_entry']]['text'])
  self.assertEqual(Counter(r['passage_role'] for r in nc),{'root_verse':20,'quoted_verse':7,'quoted_prose':2,'exposition':101})
 def test_exact_new_rules_and_held_causality(self):
  rows=receipt_index(self.index);expected={k:v for p in NEW_PACKS for k,v in FINGERPRINT_RULES[p].items()}
  actual={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges'] if is_new_ref(e['sutta_ref']) and e['relation_type'] not in ('mentions','part_of')}
  self.assertEqual(len(expected),49);self.assertEqual(set(expected),set(actual))
  identity=sorted([*k,v[1]] for k,v in expected.items())
  self.assertEqual(hashlib.sha256(json.dumps(identity,ensure_ascii=False,separators=(',',':')).encode()).hexdigest(),'52ecbe3578b10c7c5e5f17858555c69a161e341a78b6c99a9382af5f4e8eab95')

  for k,e in actual.items():
   self.assertEqual(expected[k][1],fingerprint(rows[k[0]]));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertNotIn((k[0],k[2],k[1],k[3]),actual)
  self.assertFalse(any(k[0]=='nc14.3#s03' for k in actual))
  self.assertNotIn('views_taint',CANONICAL_TERMS)
  self.assertIn('four taints',actual['nc12.5#s03','asava','sensual_taint','described_as']['editorial_scope'])
  for p in NEW_PACKS:self.assertEqual(self.report['collections'][p]['mention_telemetry']['canonical_targets_scanned'],281)
 def test_reviewed_sense_holds_never_promoted(self):
  holds={('nc12.1#s08','dhamma'),('nc12.3#s03','dhamma'),('nc13.1#s02','dhamma'),('nc13.3#s03','dhamma'),('nc14.3#s02','kamma'),('nc14.3#s01','dhamma'),('nc14.3#s03','dhamma'),('nc14.5#s04','dhamma')}
  verified={(e['sutta_ref'],e['target_id']) for e in self.graph['edges'] if e['relation_type']=='mentions'}
  held={(e['sutta_ref'],e['target_id']) for e in self.held if e['relation_type']=='mentions' and e.get('review_reason')=='reviewed_lexical_sense_ambiguous'}
  self.assertFalse(holds & verified)
  self.assertEqual(holds & held,holds)
 def test_boundary_drift_fails(self):
  raw=json.loads(read_raw('kn-nc-5.json'))
  for fn,p in [(build_culaniddesa_kappa,54),(build_culaniddesa_jatukanni,61),(build_culaniddesa_bhadravudha,67),(build_culaniddesa_udaya,77)]:
   bad=json.loads(json.dumps(raw));bad['pages'][p]['sinh']['entries'][0]['text']+='x'
   with self.assertRaisesRegex(ValueError,'witness'):fn(json.dumps(bad).encode(),None)
