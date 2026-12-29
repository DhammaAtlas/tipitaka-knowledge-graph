"""Twelfth chapter: exact pair coverage and byte-identical projection of v157."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_culaviyuha import build_mahaniddesa_culaviyuha,REPEATS,TRANSITIONS,CITED,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint

def pre_culaviyuha_graph(g):
    from test_ontology_fifteenth import pre_fifteenth_graph
    g=pre_fifteenth_graph(g)
    prior=dict(g)
    prior['nodes']=[n for n in g['nodes'] if not n['id'].startswith('mnd12')]
    prior['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('mnd12.')]
    for f in ('anchors','record_metadata'):prior[f]={k:v for k,v in g[f].items() if not k.startswith('mnd12.')}
    prior['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-12',)}
    return prior

class CulaviyuhaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-6.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_culaviyuha(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),82);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES)
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd12.1#s01','kn-mn-6/113-9','mnd12.17#s05','kn-mn-6/127-2'))
  self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=17,exposition=65))
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='quoted_verse'},CITED)
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS))
  for r in rows:
   p,i=r['source_page'],r['source_entry']
   self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text'])
   self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
   self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(113,6,'pali','bad opening'),(127,5,'sinh','bad close'),(127,7,'pali','bad next chapter'),(114,5,'sinh','bad reprise'),(122,4,'pali','wrong speaker'),(126,5,'pali','12. 9.'),(127,2,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_culaviyuha(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  digest=lambda x:hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());old=pre_culaviyuha_graph(g)
  self.assertEqual(digest(old),'29bd5ae7cc6bfaac8d1beb77b3b7cd67acb404036cbaeb2a3624c7d4d3d7cd62')
  held=json.loads((ROOT/'graph/needs_review.json').read_text());from test_ontology_fifteenth import prior_held
  held=prior_held(held)
  self.assertEqual(digest([e for e in held if not e['sutta_ref'].startswith('mnd12.')]),'27ab514e3ce70476857627ffa0ce5ec42cd967d37ebf7e1984d90f141d99f180')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-12']['mention_telemetry']['canonical_targets_scanned'],243)
  rules=FINGERPRINT_RULES['mnd-12'];self.assertEqual(len(rules),13)
  rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd12.')}
  self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),99)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)

  from ontology_headwords import SENSE_OVERLAP
  for (ref,target),reason in SENSE_OVERLAP.items():
   if ref.startswith('mnd12.'):
    self.assertNotIn((ref,ref,target,'mentions'),es)
    self.assertTrue(any(e['sutta_ref']==ref and e['target_id']==target and e['review_reason']==reason for e in held))
  self.assertIn(('mnd12.7#s02','eightfold_path','cessation_suffering','leads_to'),es)
