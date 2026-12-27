"""Exact chapter-eight scope and preserved previous graph."""
import unittest,json,sys,hashlib
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_pasura import build_mahaniddesa_pasura,REPEATS,TRANSITIONS,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint
class PasuraTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-6.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_pasura(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),60);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES)
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd8.1#s01','kn-mn-6/29-8','mnd8.11#s10','kn-mn-6/43-0'))
  self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=11,exposition=49))
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS|{(39,0)}))
  for r in rows:
   p,i=r['source_page'],r['source_entry']
   self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text'])
   self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
   self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(29,5,'pali','bad opening'),(43,3,'sinh','bad close'),(43,5,'pali','bad next chapter'),(30,5,'sinh','bad reprise'),(31,6,'pali','wrong attribution'),(38,4,'pali','8. 9.'),(43,0,'sinh',''),(39,0,'pali','not abbreviated')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_pasura(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());from test_ontology_thirteenth import pre_thirteenth_graph;prior=pre_thirteenth_graph(g);old=dict(prior)
  old['nodes']=[n for n in prior['nodes'] if not n['id'].startswith('mnd8')]
  old['edges']=[e for e in prior['edges'] if not e['sutta_ref'].startswith('mnd8.')]
  for f in ('anchors','record_metadata'):old[f]={k:v for k,v in prior[f].items() if not k.startswith('mnd8.')}
  old['collections']={k:v for k,v in prior['collections'].items() if k!='mnd-8'}
  self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'d144222e5f8d6ca668dd07b2196aebb8e1e68e4725e93e133e62223f50dc7292')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-8']['mention_telemetry']['canonical_targets_scanned'],214)
  rules=FINGERPRINT_RULES['mnd-8'];self.assertEqual(len(rules),14)
  rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd8.')}
  self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),71)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)
