"""Pin the tenth chapter and project the exact previously released v154 graph."""
import unittest,json,sys,hashlib
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_purabheda import build_mahaniddesa_purabheda,REPEATS,TRANSITIONS,CITED,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint
def pre_purabheda_graph(g):
    from test_ontology_fourteenth import pre_fourteenth_graph
    g=pre_fourteenth_graph(g)
    prior=dict(g)
    prior['nodes']=[n for n in g['nodes'] if not n['id'].startswith('mnd10')]
    prior['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('mnd10.')]
    for f in ('anchors','record_metadata'):prior[f]={k:v for k,v in g[f].items() if not k.startswith('mnd10.')}
    prior['collections']={k:v for k,v in g['collections'].items() if k!='mnd-10'}
    return prior
class PurabhedaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-6.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_purabheda(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),105);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES)
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd10.1#s01','kn-mn-6/61-8','mnd10.14#s06','kn-mn-6/91-2'))
  self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=14,quoted_verse=6,exposition=85))
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='quoted_verse'},CITED)
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS))
  for r in rows:
   p,i=r['source_page'],r['source_entry']
   self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text'])
   self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
   self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(61,5,'pali','bad opening'),(91,5,'sinh','bad close'),(91,7,'pali','bad next chapter'),(62,5,'sinh','bad reprise'),(68,2,'pali','wrong speaker'),(84,0,'pali','wrong quotation'),(90,2,'pali','10. 9.'),(91,2,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_purabheda(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());old=pre_purabheda_graph(g)
  self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'652b60027da714087bab5321c7feb5818b38c6b9f6b84407cbf0adc551e901b8')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-10']['mention_telemetry']['canonical_targets_scanned'],243)
  rules=FINGERPRINT_RULES['mnd-10'];self.assertEqual(len(rules),12)
  rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd10.')}
  self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),119)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)
  held=json.loads((ROOT/'graph/needs_review.json').read_text());from test_ontology_fourteenth import IDS
  from test_ontology_fifteenth import prior_held
  prior=[e for e in prior_held(held) if not e['sutta_ref'].startswith(('mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.')) and e['target_id'] not in IDS]
  self.assertEqual(hashlib.sha256((json.dumps(prior,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'108333d1d55d682124990d33d8b2a1a708d59a3b07bd5d52b129270f7e2ab755')
  for ref,target in [('mnd10.3#s08','magga'),('mnd10.7#s05','dhamma'),('mnd10.14#s05','dhamma'),('mnd10.6#s04','dhamma')]:
   self.assertNotIn((ref,ref,target,'mentions'),es)
   self.assertTrue(any(e['sutta_ref']==ref and e['target_id']==target and e['review_reason'] in ('reviewed_lexical_sense_overlap','reviewed_lexical_sense_ambiguous') for e in held))
  self.assertIn(('mnd10.8#s04','mnd10.8#s04','dhamma','mentions'),es)
