"""Exact scoped Mahāniddesa receipt and range regression."""
from pathlib import Path
import json,unittest,sys,copy
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_mahaniddesa import build_mahaniddesa_kama,ROOTS,REPEATS,TRANSITIONS,RANGES,HEADINGS
from ingest_bjt import read_raw
from source_ranges import verify_source_ranges
from reviewed_semantics import fingerprint
class MahāniddesaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn.json');cls.book=json.loads(cls.raw);cls.section=build_mahaniddesa_kama(cls.raw,b'')
 def test_scope_and_native_receipts(self):
  r=self.section['segments'];self.assertEqual(len(r),69)
  self.assertEqual([s['segment_count'] for s in self.section['suttas']],[10,8,12,8,21,10])
  self.assertEqual((r[0]['id'],r[0]['bjt_anchor'],r[-1]['id'],r[-1]['bjt_anchor']),('mnd1.1#s01','kn-mn/0-6','mnd1.6#s10','kn-mn/14-3'))
  coords={(x['source_page'],x['source_entry']) for x in r}
  self.assertEqual({(x['source_page'],x['source_entry']) for x in r if x['passage_role']=='root_verse'},ROOTS)
  self.assertFalse(coords&(REPEATS|TRANSITIONS|set(HEADINGS)))
  self.assertEqual({(x['source_page'],x['source_entry']) for x in r if 'source_entries' in x},set(RANGES))
  verify_source_ranges(self.book,r)
  for x in r:
   p,i=x['source_page'],x['source_entry']
   self.assertEqual(x['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
   self.assertEqual(x['pali'],self.book['pages'][p]['pali']['entries'][i]['text']+('\n'+self.book['pages'][p]['pali']['entries'][i+1]['text'] if (p,i) in RANGES else ''))
 def test_fail_closed_boundaries_and_ranges(self):
  for p,i,lang,text in [(0,4,'pali','bad heading'),(14,6,'sinh','bad closing'),(15,1,'sinh','wrong next'),(10,3,'sinh','invented translation'),(10,2,'sinh','1. wrong range'),(2,1,'sinh','wrong repeat'),(11,6,'pali','1. 7.')]:
   b=copy.deepcopy(self.book);b['pages'][p][lang]['entries'][i]['text']=text
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_kama(json.dumps(b).encode(),b'')
  b=copy.deepcopy(self.book);b['pages'][6]['sinh']['entries'].pop()
  with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_kama(json.dumps(b).encode(),b'')
 def test_graph_rules_and_coverage(self):
  report=json.loads((ROOT/'graph/verification_report.json').read_text());g=json.loads((ROOT/'graph/verified_graph.json').read_text())
  edges=[e for e in g['edges'] if e['sutta_ref'].startswith('mnd1.')];claims=[e for e in edges if e['relation_type'] not in {'mentions','part_of'}]
  self.assertEqual(len(claims),12);self.assertEqual(sum(e['relation_type']=='part_of' for e in edges),75)
  self.assertEqual(report['collections']['mnd']['mention_telemetry']['canonical_targets_scanned'],179)
  rows={r['id']:r for r in self.section['segments']}
  for e in claims:
   row=rows[e['sutta_ref']];self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
  self.assertEqual(sum('source_entries' in rows[e['sutta_ref']] for e in claims),3)
  held={(e['sutta_ref'],e['target_id']):e['review_reason'] for e in json.loads((ROOT/'graph/needs_review.json').read_text())}
  self.assertEqual(held[('mnd1.2#s04','kamma')],'reviewed_lexical_sense_overlap')
  for ref in ('mnd1.5#s10','mnd1.5#s11','mnd1.5#s12'):self.assertEqual(held[(ref,'dhamma')],'reviewed_lexical_sense_ambiguous')
  # Reconstruct the exact prior v136 corpus by removing only the new verified leaf.
  import hashlib
  from test_ontology_tenth import pre_tenth_graph
  g=pre_tenth_graph(g)
  old=dict(g)
  old['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('mnd1','mnd2'))]
  old['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith(('mnd1.','mnd2.'))]
  for field in ('anchors','record_metadata'):old[field]={k:v for k,v in g[field].items() if not k.startswith(('mnd1.','mnd2.'))}
  old['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd','mnd-2')}
  self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'3e455e2c4ce173d8d9ab50837e145d75f856e00493a668ca04c06dc48af7240c')
