"""Exact opening recension, multi-row alignment and unchanged v168 evidence."""
import unittest,sys,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_culaniddesa import build_culaniddesa_opening
from ingest_bjt import read_raw
from source_ranges import verify_source_ranges
from extract_graph import FINGERPRINT_RULES,CANONICAL_TERMS
from reviewed_semantics import fingerprint
def prior_graph(g):
    from test_culaniddesa_ajita import prior_graph as pre_ajita
    g=pre_ajita(g)
    out=dict(g)
    out['nodes']=[n for n in g['nodes'] if not n['id'].startswith('nc1')]
    out['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('nc1.')]
    for k in ('anchors','record_metadata'):out[k]={ref:v for ref,v in g[k].items() if not ref.startswith('nc1.')}
    out['collections']={k:v for k,v in g['collections'].items() if k!='nc'}
    return out
def prior_held(rows):return [e for e in __import__('test_ontology_eighteenth').prior_held(rows) if not e['sutta_ref'].startswith(('nc1.','nc2.'))]
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class CulaniddesaOpeningTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.raw=read_raw('kn-nc.json');cls.book=json.loads(cls.raw);cls.result=build_culaniddesa_opening(cls.raw,None)
 def test_scope_and_range(self):
    rows=self.result['segments'];self.assertEqual(len(rows),170);self.assertEqual([s['segment_count'] for s in self.result['suttas']],[54,8,3,6,12,8,8,7,4,4,4,5,4,7,4,4,4,8,16])
    self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc/0-6','kn-nc/25-6'))
    self.assertEqual([r['id'] for r in rows if 'source_entries' in r],['nc1.1#s31','nc1.8#s05','nc1.19#s06','nc1.19#s07','nc1.19#s08'])
    verify_source_ranges(self.book,rows)
    for r in rows:
      if 'source_entries' not in r:
       p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
 def test_perturbations_rejected(self):
    for p,i,l in [(0,5,'pali'),(3,3,'sinh'),(25,7,'pali'),(26,0,'sinh'),(14,2,'sinh')]:
      b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']+='x'
      with self.assertRaisesRegex(ValueError,'alignment'):build_culaniddesa_opening(json.dumps(b),None)
 def test_exact_baseline_and_new_claims(self):
    g=json.loads((ROOT/'graph/verified_graph.json').read_text());h=json.loads((ROOT/'graph/needs_review.json').read_text())
    self.assertEqual(digest(prior_graph(g)),'44e3592831d36d8cb2d8e64488192265d96362c9527b7733b091ea697af6ee34')
    self.assertEqual(digest(prior_held(h)),'88fec058ca6cd78404993010e77cebfb0ff32644fc7559012467b839e5938b16')
    rows={r['id']:r for r in self.result['segments']};rules=FINGERPRINT_RULES['nc'];self.assertEqual(len(rules),14)
    edges={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('nc1.')}
    for k,(scope,sha) in rules.items():
      e=edges[k];self.assertEqual(fingerprint(rows[k[0]]),sha);self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertTrue(e['editorial_conditions'])
    report=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(report['collections']['nc']['mention_telemetry']['canonical_targets_scanned'],271)
 def test_proper_names_and_ambiguous_senses_are_held(self):
    from ontology_headwords import SENSE_OVERLAP
    h=json.loads((ROOT/'graph/needs_review.json').read_text())
    g=json.loads((ROOT/'graph/verified_graph.json').read_text())
    want={k:v for k,v in SENSE_OVERLAP.items() if k[0].startswith('nc1.')}
    self.assertEqual(len(want),14)
    self.assertEqual({(e['sutta_ref'],e['target_id']):e['review_reason'] for e in h if (e['sutta_ref'],e['target_id']) in want},want)
    self.assertFalse(set(want)&{(e['sutta_ref'],e['target_id']) for e in g['edges'] if e['relation_type']=='mentions'})
