"""Chapter 5 exact scope and prior release preservation."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_parama import build_mahaniddesa_parama,ROOTS,REPEATS,TRANSITIONS
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint

def pre_parama_graph(g):
 from test_ontology_twelfth import pre_twelfth_graph
 g=pre_twelfth_graph(g)
 old=dict(g);old['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('mnd5','mnd6'))]
 old['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith(('mnd5.','mnd6.'))]
 for f in ('anchors','record_metadata'):old[f]={k:v for k,v in g[f].items() if not k.startswith(('mnd5.','mnd6.'))}
 old['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-5','mnd-6')}
 return old
class ParamaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_parama(cls.raw,b'')
 def test_exact_native_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),40);self.assertEqual([s['segment_count'] for s in self.src['suttas']],[5,4,4,4,5,5,4,9]);self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd5.1#s01','kn-mn/69-9','mnd5.8#s09','kn-mn/79-0'));self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='root_verse'},ROOTS);self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS));self.assertEqual(sum(r['passage_role']=='exposition' for r in rows),32)
  for r in rows:
   p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertNotIn('source_entries',r)
 def test_reject_alignment_changes(self):
  for p,i,l,v in [(69,6,'pali','wrong opening'),(69,7,'pali','wrong attribution'),(79,3,'sinh','wrong close'),(70,4,'sinh','false repeat'),(75,4,'pali','wrong marker'),(77,0,'pali','5. 9.'),(79,0,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_parama(json.dumps(b).encode(),b'')
 def test_rules_and_prior_exact(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());p=pre_parama_graph(g);self.assertEqual(hashlib.sha256((json.dumps(p,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'b153be1ac01bd5baaddd16e89b0635881d0f6a29be6b5046caa897a5b17db2db')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-5']['mention_telemetry']['canonical_targets_scanned'],225);self.assertEqual(len(CANONICAL_TERMS),225)
  rules=FINGERPRINT_RULES['mnd-5'];self.assertEqual(len(rules),10);rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd5.')};self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),48)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)
