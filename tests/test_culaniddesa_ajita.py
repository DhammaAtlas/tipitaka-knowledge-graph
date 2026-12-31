"""Exact native chapter, reviewed semantic direction, unchanged v169 projection."""
import unittest,sys,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_culaniddesa_ajita import build_culaniddesa_ajita
from ingest_bjt import read_raw
from source_ranges import verify_source_ranges
from extract_graph import FINGERPRINT_RULES,CANONICAL_TERMS
from reviewed_semantics import fingerprint
def prior_graph(g):
    from test_ontology_eighteenth import prior_graph as pre_eighteenth
    g=pre_eighteenth(g)
    out=dict(g);out['nodes']=[n for n in g['nodes'] if not n['id'].startswith('nc2')]
    out['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('nc2.')]
    for k in ('anchors','record_metadata'):out[k]={ref:v for ref,v in g[k].items() if not ref.startswith('nc2.')}
    out['collections']={k:v for k,v in g['collections'].items() if k!='nc-1'};return out
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class AjitaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.raw=read_raw('kn-nc.json');cls.book=json.loads(cls.raw);cls.result=build_culaniddesa_ajita(cls.raw,None)
 def test_scope(self):
    rows=self.result['segments'];self.assertEqual(len(rows),77);self.assertEqual([s['segment_count'] for s in self.result['suttas']],[6,10,5,13,5,5,11,22]);self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc/26-2','kn-nc/43-5'))
    verify_source_ranges(self.book,rows)
    for r in rows:
      p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
 def test_mutations(self):
    for p,i,l in [(26,0,'pali'),(32,3,'sinh'),(43,4,'pali'),(44,0,'sinh')]:
      b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']+='x'
      with self.assertRaisesRegex(ValueError,'alignment'):build_culaniddesa_ajita(json.dumps(b),None)
 def test_prior_and_semantics(self):
    g=json.loads((ROOT/'graph/verified_graph.json').read_text());h=json.loads((ROOT/'graph/needs_review.json').read_text())
    self.assertEqual(digest(prior_graph(g)),'32d33dc9bfa54eae341ed556dd691223f50a92e9a430d7521df53652018056ff')
    self.assertEqual(digest([e for e in __import__('test_ontology_eighteenth').prior_held(h) if not e['sutta_ref'].startswith('nc2.')]),'4e14340a6df333f495032fd59b3efc557668cff72b750c7c2bf2fc9eb8ba5c24')
    rows={r['id']:r for r in self.result['segments']};rules=FINGERPRINT_RULES['nc-1'];self.assertEqual(len(rules),16)
    es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('nc2.')}
    for k,(scope,sha) in rules.items():
      e=es[k];self.assertEqual(fingerprint(rows[k[0]]),sha);self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertTrue(e['editorial_conditions']);self.assertNotIn((k[0],k[2],k[1],k[3]),es)
    report=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(report['collections']['nc-1']['mention_telemetry']['canonical_targets_scanned'],281)

 def test_full_targeted_mention_partition(self):
    g=json.loads((ROOT/'graph/verified_graph.json').read_text());h=json.loads((ROOT/'graph/needs_review.json').read_text())
    expected=json.loads((ROOT/'tests/fixtures/nc_ajita_mention_refs.json').read_text())
    actual={}
    for status,es in [('verified',g['edges']),('quarantined',h)]:
      es=[e for e in es if e['relation_type']=='mentions' and e['sutta_ref'].startswith('nc2.') and e['target_id'] not in (__import__('test_ontology_eighteenth').IDS | __import__('test_ontology_nineteenth').IDS | __import__('test_ontology_twentieth').IDS)]
      actual[status]={k:sorted(e['sutta_ref'] for e in es if e['target_id']==k) for k in sorted({e['target_id'] for e in es})}
    self.assertEqual(actual,expected)
    self.assertEqual(sum(map(len,actual['verified'].values())),224)
    self.assertEqual(sum(map(len,actual['quarantined'].values())),180)
    from ontology_headwords import SENSE_OVERLAP
    overlap={k:v for k,v in SENSE_OVERLAP.items() if k[0].startswith('nc2.')}
    self.assertEqual(len(overlap),7)
    self.assertEqual({(e['sutta_ref'],e['target_id']):e['review_reason'] for e in h if (e['sutta_ref'],e['target_id']) in overlap},overlap)
