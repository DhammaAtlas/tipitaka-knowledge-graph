"""Chapter 6 pinned exact scope, no mutation of earlier corpus."""
import unittest,json,sys,hashlib
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_jara import build_mahaniddesa_jara,ROOTS,REPEATS,TRANSITIONS,RESTATEMENTS,CONCLUSIONS,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint
def pre_jara_graph(g):
 from test_ontology_twelfth import pre_twelfth_graph
 g=pre_twelfth_graph(g)
 old=dict(g);old['nodes']=[n for n in g['nodes'] if not n['id'].startswith('mnd6')]
 old['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('mnd6.')]
 for f in ('anchors','record_metadata'):old[f]={k:v for k,v in g[f].items() if not k.startswith('mnd6.')}
 old['collections']={k:v for k,v in g['collections'].items() if k!='mnd-6'}
 return old
class JaraTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-6.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_jara(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),80);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES);self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd6.1#s01','kn-mn-6/0-4','mnd6.10#s06','kn-mn-6/14-2'));self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=10,quoted_verse=21,quoted_prose=3,exposition=46))
  coords={(r['source_page'],r['source_entry']) for r in rows};self.assertFalse(coords&(REPEATS|TRANSITIONS|RESTATEMENTS));self.assertTrue(CONCLUSIONS<=coords)
  for r in rows:
   p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(0,1,'pali','bad opening'),(14,5,'sinh','bad close'),(14,7,'pali','bad next chapter'),(3,4,'sinh','bad reprise'),(3,9,'pali','wrong attribution'),(5,1,'sinh','unsupported replacement'),(10,5,'pali','6. 9.'),(14,2,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_jara(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());old=pre_jara_graph(g);self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'d8978a3830a214f25b4cb45dff947a3547156e13500fbe0865556bc5d758a5ac')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-6']['mention_telemetry']['canonical_targets_scanned'],271)
  rules=FINGERPRINT_RULES['mnd-6'];self.assertEqual(len(rules),15);rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd6.')};self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),90)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)
