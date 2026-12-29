"""Thirteenth chapter: exact pair coverage and byte-identical projection of v160."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_mahaviyuha import build_mahaniddesa_mahaviyuha,REPEATS,TRANSITIONS,CITED,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint

def pre_mahaviyuha_graph(g):
    from test_ontology_sixteenth import pre_sixteenth_graph
    g=pre_sixteenth_graph(g)
    prior=dict(g)
    prior['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('mnd13','mnd14','mnd15','mnd16'))]
    prior['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith(('mnd13.','mnd14.','mnd15.','mnd16.'))]
    for f in ('anchors','record_metadata'):prior[f]={k:v for k,v in g[f].items() if not k.startswith(('mnd13.','mnd14.','mnd15.','mnd16.'))}
    prior['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-13','mnd-14','mnd-15','mnd-16')}
    return prior

class MahaviyuhaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-6.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_mahaviyuha(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),119);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES)
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd13.1#s01','kn-mn-6/127-10','mnd13.20#s22','kn-mn-6/151-0'))
  self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=20,quoted_verse=9,exposition=90))
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='quoted_verse'},CITED)
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS))
  for r in rows:
   p,i=r['source_page'],r['source_entry']
   self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text'])
   self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
   self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(127,7,'pali','bad opening'),(151,3,'sinh','bad close'),(127,5,'pali','bad previous close'),(128,5,'sinh','bad reprise'),(128,4,'pali','wrong speaker'),(147,3,'pali','13. 9.'),(148,2,'sinh',''),(151,0,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_mahaviyuha(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  digest=lambda x:hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());old=pre_mahaviyuha_graph(g)
  self.assertEqual(digest(old),'88d01b52442bdd16009c4ea9186ac36fa444e00338f5e1bb673f8530e7a229ef')
  held=json.loads((ROOT/'graph/needs_review.json').read_text());
  from test_ontology_sixteenth import prior_held
  held=prior_held(held);
  self.assertEqual(digest([e for e in held if not e['sutta_ref'].startswith(('mnd13.','mnd14.','mnd15.','mnd16.'))]),'d527b96e2409701733db12e5b3aebe8736063a056525c066ad22ed37320b205c')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-13']['mention_telemetry']['canonical_targets_scanned'],243)
  rules=FINGERPRINT_RULES['mnd-13'];self.assertEqual(len(rules),15)
  rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd13.')}
  self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),139)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)

  from ontology_headwords import SENSE_OVERLAP
  for (ref,target),reason in SENSE_OVERLAP.items():
   if ref.startswith('mnd13.'):
    self.assertNotIn((ref,ref,target,'mentions'),es)
    self.assertTrue(any(e['sutta_ref']==ref and e['target_id']==target and e['review_reason']==reason for e in held))
  self.assertIn(('mnd13.2#s05','nibbana','tanha_ending','described_as'),es)
