"""Fifteenth Mahāniddesa chapter: exact native pairs and prior release preservation."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_mahaniddesa_attadanda import build_mahaniddesa_attadanda,REPEATS,TRANSITIONS,CITED,SIZES
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_semantics import fingerprint

def pre_attadanda_graph(g):
    from test_ontology_seventeenth import pre_seventeenth_graph
    g=pre_seventeenth_graph(g)
    old=dict(g)
    old['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('mnd15','mnd16'))]
    old['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith(('mnd15.','mnd16.'))]
    for f in ('anchors','record_metadata'):old[f]={k:v for k,v in g[f].items() if not k.startswith(('mnd15.','mnd16.'))}
    old['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-15','mnd-16')}
    return old

def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class AttadandaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn-14.json');cls.book=json.loads(cls.raw);cls.src=build_mahaniddesa_attadanda(cls.raw,b'')
 def test_exact_scope(self):
  rows=self.src['segments'];self.assertEqual(len(rows),154);self.assertEqual([s['segment_count'] for s in self.src['suttas']],SIZES)
  self.assertEqual((rows[0]['id'],rows[0]['bjt_anchor'],rows[-1]['id'],rows[-1]['bjt_anchor']),('mnd15.1#s01','kn-mn-14/46-4','mnd15.20#s04','kn-mn-14/80-0'))
  self.assertEqual(Counter(r['passage_role'] for r in rows),dict(root_verse=20,quoted_verse=32,quoted_prose=2,exposition=100))
  self.assertEqual({(r['source_page'],r['source_entry']) for r in rows if r['passage_role']=='quoted_verse'},CITED)
  self.assertFalse({(r['source_page'],r['source_entry']) for r in rows}&(REPEATS|TRANSITIONS))
  for r in rows:
   p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertNotIn('source_entries',r)
 def test_invalid_scope_holds(self):
  for p,i,l,v in [(46,1,'pali','bad opening'),(80,3,'sinh','bad close'),(80,5,'pali','bad next heading'),(49,5,'sinh','bad reprise'),(49,4,'pali','wrong speaker'),(79,4,'pali','15. 9.'),(75,1,'sinh',''),(80,0,'sinh','')]:
   b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']=v
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_attadanda(json.dumps(b).encode(),b'')
 def test_claims_and_prior(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());self.assertEqual(digest(pre_attadanda_graph(g)),'2897f6caabf7945a718b792ae423f3a913ca669633252b2c9fe086158611c773')
  held=json.loads((ROOT/'graph/needs_review.json').read_text());from test_ontology_seventeenth import prior_held
  self.assertEqual(digest([e for e in prior_held(held) if not e['sutta_ref'].startswith(('mnd15.','mnd16.'))]),'9caf5c3cf2313856dcac244f44b9a36589124e9ad60cca47b36331ecc15bb54f')
  rpt=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(rpt['collections']['mnd-15']['mention_telemetry']['canonical_targets_scanned'],281)
  rules={k:v for k,v in FINGERPRINT_RULES['mnd-15'].items() if not ({k[1],k[2]} & __import__('test_ontology_nineteenth').IDS)};self.assertEqual(len(rules),14)
  rows={r['id']:r for r in self.src['segments']};es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('mnd15.')};self.assertEqual(sum(e['relation_type']=='part_of' for e in es.values()),174)
  for k,(scope,sha) in rules.items():
   e=es[k];r=rows[k[0]];self.assertEqual(fingerprint(r),sha);self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['editorial_scope'],scope);self.assertTrue(e['editorial_conditions']);self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS)
 def test_sense_quarantine(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());held=json.loads((ROOT/'graph/needs_review.json').read_text())
  from ontology_headwords import SENSE_OVERLAP
  expected={pair for pair in SENSE_OVERLAP if pair[0].startswith('mnd15.')}
  self.assertEqual(len(expected),11)
  self.assertFalse(expected&{(e['sutta_ref'],e['target_id']) for e in g['edges'] if e['relation_type']=='mentions'})
  self.assertEqual(expected,{(e['sutta_ref'],e['target_id']) for e in held if e['sutta_ref'].startswith('mnd15.') and e['review_reason']=='reviewed_lexical_sense_overlap'})
