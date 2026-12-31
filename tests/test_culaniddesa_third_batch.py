"""Additive v182 tests: immutable v181 whole corpus plus exact native receipts."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index,read_raw
from extract_graph import FINGERPRINT_RULES,CANONICAL_TERMS
from reviewed_semantics import fingerprint
from source_ranges import build_multirow_receipt,source_anchors
from ingest_culaniddesa_posala import build_culaniddesa_posala
from ingest_culaniddesa_mogharaja import build_culaniddesa_mogharaja
from ingest_culaniddesa_pingiya import build_culaniddesa_pingiya
NEW_PACKS={'nc-14','nc-15','nc-16'}
NEW_KEYS={'culaniddesa_posala','culaniddesa_mogharaja','culaniddesa_pingiya'}
NEW_PREFIX=('nc15.','nc16.','nc17.')
def is_new_ref(ref):return ref.startswith(NEW_PREFIX)
def is_new_node(ref):return is_new_ref(ref) or ref in {'nc15-vagga-1','nc16-vagga-1','nc17-vagga-1'}
def prior_graph(g):
 return {**g,'nodes':[n for n in g['nodes'] if not is_new_node(n['id'])],'edges':[e for e in g['edges'] if not is_new_ref(e['sutta_ref'])],'anchors':{k:v for k,v in g['anchors'].items() if not is_new_ref(k)},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not is_new_ref(k)},'collections':{k:v for k,v in g['collections'].items() if k not in NEW_PACKS}}
def prior_held(h):return [e for e in h if not is_new_ref(e['sutta_ref'])]
def prior_index(i):return {k:v for k,v in i.items() if k not in NEW_KEYS}
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class ThirdBatch(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.index=json.loads((ROOT/'data/processed/verses.json').read_text());cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text());cls.held=json.loads((ROOT/'graph/needs_review.json').read_text());cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
 def test_exact_v181_corpus_unchanged(self):
  self.assertEqual(digest(prior_graph(self.graph)),'979449ac0739c96cc203884a3568b7ea1f16839fd9dbd8c67016730b3e474ba6')
  self.assertEqual(digest(prior_held(self.held)),'6f6f6ed789f992b76c2d563ea6c194b3e3f364a1d3c199389bed2568a118078d')
  self.assertEqual(digest(prior_index(self.index)),'f833555dada3fd95e8b8d420276aa8eafe38d12e1c5b99a7df7b2b09523616c1')
 def test_rows_replay_and_exact_asymmetric_ranges(self):
  raw=json.loads(read_raw('kn-nc-5.json'));rows=receipt_index(self.index);nc=[r for k,r in rows.items() if is_new_ref(k)]
  self.assertEqual(len(nc),112);self.assertEqual(Counter(r['id'].split('.')[0] for r in nc),{'nc15':32,'nc16':53,'nc17':27})
  self.assertEqual(Counter(r['passage_role'] for r in nc),{'root_verse':12,'exposition':81,'quoted_verse':3,'quoted_prose':16})
  expected={'nc16.1#s04':('f7cad2adf7b47869e534696ae78c3f9092aa2d972fe50a03660d3cae0759c41a','kn-nc-5/86-5','kn-nc-5/86-5','kn-nc-5/87-0'),'nc16.4#s12':('4780fe3b216e3dca15ea31cde4cf457737d255bb6b317e0cf2bc84bb33490faf','kn-nc-5/99-0','kn-nc-5/99-0','kn-nc-5/99-1'),'nc16.4#s13':('53e8eb2cc4e6c17795a8d40ff53b1aa5194f8fdafbb7b8bdf947864820d04a97','kn-nc-5/99-2','kn-nc-5/99-1','kn-nc-5/99-3')}
  self.assertEqual({r['id'] for r in nc if 'source_entries'in r},set(expected))
  for r in nc:
   if r['id'] in expected:
    sha,pa,si,end=expected[r['id']];self.assertEqual(fingerprint(r),sha);self.assertEqual(source_anchors(r),{'pali':pa,'sinhala':si});self.assertEqual(r['bjt_anchor_end'],end)
    self.assertTrue(all(r[k]==v for k,v in build_multirow_receipt(raw,r['source_entries']).items()))
   else:
    self.assertEqual(r['pali'],raw['pages'][r['source_page']]['pali']['entries'][r['source_entry']]['text']);self.assertEqual(r['sinhala'],raw['pages'][r['source_page']]['sinh']['entries'][r['source_entry']]['text'])
  self.assertFalse(any(e['sutta_ref'] in expected and e['relation_type'] not in ('mentions','part_of') for e in self.graph['edges']))
 def test_rules_and_bounds(self):
  rows=receipt_index(self.index);expected={k:v for p in NEW_PACKS for k,v in FINGERPRINT_RULES[p].items()};actual={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges'] if is_new_ref(e['sutta_ref']) and e['relation_type'] not in ('mentions','part_of')}
  self.assertEqual(len(expected),33);self.assertEqual(set(actual),set(expected))
  identity=sorted([*k,v[1]] for k,v in expected.items());self.assertEqual(hashlib.sha256(json.dumps(identity,ensure_ascii=False,separators=(',',':')).encode()).hexdigest(),'fb9c4e514849bea6a8bbf714608b2757f3d814fa89af3782bb26f6e3b0da4648')
  for k,e in actual.items():
   self.assertEqual(expected[k][1],fingerprint(rows[k[0]])); self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertNotIn((k[0],k[2],k[1],k[3]),actual)
  self.assertNotIn(('nc15.3#s03','rupa','consciousness','conditions'),actual)
  for p in NEW_PACKS:self.assertEqual(self.report['collections'][p]['mention_telemetry']['canonical_targets_scanned'],281)
  raw=json.loads(read_raw('kn-nc-5.json'))
  for fn,p in [(build_culaniddesa_posala,86),(build_culaniddesa_mogharaja,102),(build_culaniddesa_pingiya,109)]:
   bad=json.loads(json.dumps(raw));bad['pages'][p]['sinh']['entries'][0]['text']+='x'
   with self.assertRaisesRegex(ValueError,'witness'):fn(json.dumps(bad).encode(),None)

 def test_reviewed_holds_and_curated_continuation_rejects_changed_source(self):
  from ontology_headwords import SENSE_OVERLAP
  wanted={(r,t) for r,t in SENSE_OVERLAP if is_new_ref(r)}
  self.assertEqual(len(wanted),18)
  held={(e['sutta_ref'],e['target_id']) for e in self.held if e['relation_type']=='mentions' and e.get('review_reason')=='reviewed_lexical_sense_ambiguous'}
  verified={(e['sutta_ref'],e['target_id']) for e in self.graph['edges'] if e['relation_type']=='mentions'}
  self.assertEqual(wanted & held,wanted);self.assertFalse(wanted & verified)
  rows=receipt_index(self.index);raw=json.loads(read_raw('kn-nc-5.json'))
  for ref,page,entry in [('nc16.1#s04',87,0),('nc16.4#s12',99,0)]:
   loc=rows[ref]['source_entries'];bad=json.loads(json.dumps(raw));bad['pages'][page]['pali']['entries'][entry]['text']+='x'
   with self.assertRaisesRegex(ValueError,'fingerprint'):build_multirow_receipt(bad,loc)
   bad=json.loads(json.dumps(raw));bad['filename']='unrelated'
   with self.assertRaisesRegex(ValueError,'nonempty text row'):build_multirow_receipt(bad,loc)
   badloc=json.loads(json.dumps(loc));badloc['sinhala'].append({'page_idx':page+1,'entry_idx':0})
   with self.assertRaises(ValueError):build_multirow_receipt(raw,badloc)

 def test_full_new_edge_and_quarantine_partition(self):
  verified=[e for e in self.graph['edges'] if is_new_ref(e['sutta_ref'])]
  held=[e for e in self.held if is_new_ref(e['sutta_ref'])]
  self.assertEqual(Counter(e['relation_type'] for e in verified),{'mentions':247,'part_of':124,'conditions':10,'described_as':12,'quells':4,'leads_to':3,'causes':4})
  self.assertEqual(Counter(e['sutta_ref'].split('.')[0] for e in verified),{'nc15':100,'nc16':211,'nc17':93})
  self.assertEqual(Counter(e['sutta_ref'].split('.')[0] for e in held),{'nc15':93,'nc16':142,'nc17':67})
  def identity(e):return [e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type'],e.get('review_reason',''),e.get('evidence_gate','')]
  def sha(es):return hashlib.sha256(json.dumps(sorted(identity(e) for e in es),ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
  self.assertEqual(sha(verified),'4264f35ef33e9abf0ffe2fa5c739f8ce295ec1a7c81502c16660f55220591d7f')
  self.assertEqual(sha(held),'881e1e2315f2cda113123829dd5443eac325231d7cbdf5fb3922a6a87753beb9')
  self.assertFalse({tuple(identity(e)[:4]) for e in verified}&{tuple(identity(e)[:4]) for e in held})
