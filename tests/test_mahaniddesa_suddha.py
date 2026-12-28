"""Fourth Mahāniddesa chapter: native boundaries, no invented alignment."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_suddha import build_mahaniddesa_suddha,ROOTS,REPEATS,TRANSITIONS,QUOTED_PROSE
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES,mention_sides
from reviewed_semantics import fingerprint
class SuddhaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn.json');cls.book=json.loads(cls.raw);cls.sec=build_mahaniddesa_suddha(cls.raw,b'')
 def test_exact_native_scope(self):
  rows=self.sec['segments'];self.assertEqual(len(rows),59)
  self.assertEqual([s['segment_count'] for s in self.sec['suttas']],[5,5,19,5,7,9,5,4])
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd4.1#s01','kn-mn/57-4','mnd4.8#s04','kn-mn/69-1'))
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='root_verse'},ROOTS)
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS))
  self.assertEqual(sum(r['passage_role']=='quoted_verse' for r in rows),6)
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='quoted_prose'},QUOTED_PROSE)
  for r in rows:
   p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertNotIn('source_entries',r)
 def test_reject_alignment_changes(self):
  for p,i,l,v in [(57,1,'pali','bad heading'),(69,4,'sinh','bad closing'),(69,6,'sinh','bad next'),(61,5,'sinh','false repeat'),(68,1,'pali','bad marker'),(68,3,'pali','4. 9.'),(69,1,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_suddha(json.dumps(b).encode(),b'')
 def test_scope_fingerprints_and_full_lexicon(self):
  rows={r['id']:r for r in self.sec['segments']}
  self.assertEqual(len(CANONICAL_TERMS),234)
  rules=FINGERPRINT_RULES['mnd-4'];self.assertEqual(len(rules),30)
  for (ref,s,t,rel),(scope,digest) in rules.items():
   self.assertIn(s,CANONICAL_TERMS);self.assertIn(t,CANONICAL_TERMS);self.assertEqual(fingerprint(rows[ref]),digest);self.assertTrue(scope)
  verified=held=0
  for r in rows.values():
   for k in CANONICAL_TERMS:
    a,b=mention_sides('mnd-4',r,k);verified+=a and b;held+=a!=b
  self.assertGreater(verified,0);self.assertGreater(held,0)
if __name__=='__main__':unittest.main()

def pre_suddha_graph(g):
 from test_ontology_eleventh import pre_eleventh_graph
 g=pre_eleventh_graph(g)
 old=dict(g);old['nodes']=[n for n in g['nodes'] if not n['id'].startswith('mnd4')]
 old['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('mnd4.')]
 for f in ('anchors','record_metadata'):old[f]={k:v for k,v in g[f].items() if not k.startswith('mnd4.')}
 old['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-4',)}
 return old

class SuddhaGraphTests(unittest.TestCase):
 def test_prior_graph_exact_and_new_receipts(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text())
  p=pre_suddha_graph(g)
  self.assertEqual(hashlib.sha256((json.dumps(p,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'ec06435036d259d9e6b278a2fc6c87eb1ba41e4e475a2a9b536c24135d6b2d91')
  report=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(report['collections']['mnd-4']['mention_telemetry']['canonical_targets_scanned'],234)
  edges=[e for e in g['edges'] if e['sutta_ref'].startswith('mnd4.')];claims=[e for e in edges if e['relation_type'] not in {'mentions','part_of'}]
  self.assertEqual(len(claims),30);self.assertEqual(sum(e['relation_type']=='part_of' for e in edges),67)
  rows={r['id']:r for r in build_mahaniddesa_suddha(read_raw('kn-mn.json'),b'')['segments']}
  for e in claims:
   row=rows[e['sutta_ref']];self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
   self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertTrue(e['editorial_conditions'])
