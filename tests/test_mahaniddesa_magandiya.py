"""Pin the ninth chapter and project the exact previously released v153 graph."""
import unittest,json,sys,hashlib
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_magandiya import build_mahaniddesa_magandiya,REPEATS,TRANSITIONS,CITED,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint
def pre_magandiya_graph(g):
    from test_mahaniddesa_purabheda import pre_purabheda_graph
    g=pre_purabheda_graph(g)
    prior=dict(g)
    prior['nodes']=[n for n in g['nodes'] if not n['id'].startswith('mnd9')]
    prior['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('mnd9.')]
    for f in ('anchors','record_metadata'):prior[f]={k:v for k,v in g[f].items() if not k.startswith('mnd9.')}
    prior['collections']={k:v for k,v in g['collections'].items() if k!='mnd-9'}
    return prior
class MagandiyaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-6.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_magandiya(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),77);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES)
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd9.1#s01','kn-mn-6/43-8','mnd9.13#s04','kn-mn-6/61-0'))
  self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=13,quoted_verse=3,exposition=61))
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='quoted_verse'},CITED)
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS))
  for r in rows:
   p,i=r['source_page'],r['source_entry']
   self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text'])
   self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
   self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(43,5,'pali','bad opening'),(61,3,'sinh','bad close'),(61,5,'pali','bad next chapter'),(43,12,'sinh','bad reprise'),(47,1,'pali','wrong speaker'),(56,5,'pali','invented line'),(56,5,'sinh','wrong marker'),(60,4,'pali','9. 9.'),(61,0,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_magandiya(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());old=pre_magandiya_graph(g)
  self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'6ea850224fa398c833259b4e44b7d220d747746b66b9a916d9d65f09832feb1a')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-9']['mention_telemetry']['canonical_targets_scanned'],263)
  rules=FINGERPRINT_RULES['mnd-9'];self.assertEqual(len(rules),14)
  rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd9.')}
  self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),90)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)
  held=json.loads((ROOT/'graph/needs_review.json').read_text())
  for ref,target in [('mnd9.1#s01','tanha'),('mnd9.1#s02','tanha'),('mnd9.3#s04','sacca'),('mnd9.13#s04','magga')]:
   self.assertTrue((ref,ref,target,'mentions') not in es,ref+' '+target)
   self.assertTrue(any(e['sutta_ref']==ref and e['target_id']==target and e['review_reason']=='reviewed_lexical_sense_overlap' for e in held))
  self.assertIn(('mnd9.1#s02','mnd9.1#s02','lust','mentions'),es)
