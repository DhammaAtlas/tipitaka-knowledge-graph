"""Fourteenth chapter: exact pair coverage and byte-identical projection of v161."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_tuvataka import build_mahaniddesa_tuvataka,REPEATS,TRANSITIONS,CITED,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint

def pre_tuvataka_graph(g):
    from test_ontology_sixteenth import pre_sixteenth_graph
    g=pre_sixteenth_graph(g)
    prior=dict(g)
    prior['nodes']=[n for n in g['nodes'] if not n['id'].startswith('mnd14')]
    prior['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('mnd14.')]
    for f in ('anchors','record_metadata'):prior[f]={k:v for k,v in g[f].items() if not k.startswith('mnd14.')}
    prior['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-14',)}
    return prior

class TuvatakaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-14.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_tuvataka(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),187);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES)
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd14.1#s01','kn-mn-14/0-4','mnd14.20#s05','kn-mn-14/45-3'))
  self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=20,quoted_verse=12,quoted_prose=3,exposition=152))
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='quoted_verse'},CITED)
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS))
  for r in rows:
   p,i=r['source_page'],r['source_entry']
   self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text'])
   self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
   self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(0,1,'pali','bad opening'),(45,6,'sinh','bad close'),(46,1,'pali','bad next heading'),(3,4,'sinh','bad reprise'),(3,3,'pali','wrong speaker'),(44,5,'pali','14. 9.'),(17,0,'sinh',''),(45,3,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_tuvataka(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  digest=lambda x:hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());old=pre_tuvataka_graph(g)
  self.assertEqual(digest(old),'7ee6ec724456efc5274d040589175b9c1d948cfdbebfcfcaf4288ed9677628d8')
  held=json.loads((ROOT/'graph/needs_review.json').read_text());
  from test_ontology_sixteenth import prior_held
  held=prior_held(held);
  self.assertEqual(digest([e for e in held if not e['sutta_ref'].startswith('mnd14.')]),'635c6d73369fb3660e0156f649d8bf7b50a4f33a733b8878af285166c7ce1c8a')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-14']['mention_telemetry']['canonical_targets_scanned'],255)
  rules=FINGERPRINT_RULES['mnd-14'];self.assertEqual(len(rules),15)
  rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd14.')}
  self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),207)
  for k,(scope,digest) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),digest);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)

  from ontology_headwords import SENSE_OVERLAP
  for (ref,target),reason in SENSE_OVERLAP.items():
   if ref.startswith('mnd14.'):
    self.assertNotIn((ref,ref,target,'mentions'),es)
    self.assertTrue(any(e['sutta_ref']==ref and e['target_id']==target and e['review_reason']==reason for e in held))
  self.assertIn(('mnd14.2#s05','panna','i_am_conceit','quells'),es)
