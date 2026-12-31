"""Exact native Dhotaka coverage and immutable prior release."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_culaniddesa_dhotaka import build_culaniddesa_dhotaka
from extract_graph import FINGERPRINT_RULES,CANONICAL_TERMS
from reviewed_semantics import fingerprint
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
def prior_graph(g):
    g=__import__('test_ontology_twentieth').prior_graph(g)
    return {**g,'nodes':[n for n in g['nodes'] if not n['id'].startswith(('nc6','nc7','nc8','nc9','nc10'))],'edges':[e for e in g['edges'] if not e['sutta_ref'].startswith(('nc6.','nc7.','nc8.','nc9.','nc10.'))],'anchors':{k:v for k,v in g['anchors'].items() if not k.startswith(('nc6.','nc7.','nc8.','nc9.','nc10.'))},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not k.startswith(('nc6.','nc7.','nc8.','nc9.','nc10.'))},'collections':{k:v for k,v in g['collections'].items() if k not in {'nc-6','nc-7','nc-8','nc-9','nc-5'}}}
def prior_held(h):
    h=__import__('test_ontology_twentieth').prior_held(h)
    return [e for e in h if not e['sutta_ref'].startswith(('nc6.','nc7.','nc8.','nc9.','nc10.'))]
class DhotakaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.raw=read_raw('kn-nc-5.json');cls.book=json.loads(cls.raw);cls.result=build_culaniddesa_dhotaka(cls.raw,None)
 def test_scope(self):
    rows=self.result['segments'];self.assertEqual(len(rows),59);self.assertEqual([s['segment_count'] for s in self.result['suttas']],[6,6,10,13,5,8,5,6]);self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc-5/0-2','kn-nc-5/12-8'))
    self.assertEqual(Counter(r['passage_role'] for r in rows),{'root_verse':8,'quoted_verse':3,'exposition':48})
    self.assertTrue(any((r['source_page'],r['source_entry'])==(10,0) for r in rows))
    for r in rows:
      p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertNotIn('source_entries',r)
 def test_mutations(self):
    for p,i,l in [(0,0,'pali'),(10,0,'sinh'),(12,9,'sinh'),(13,0,'pali')]:
      b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']+='x'
      with self.assertRaisesRegex(ValueError,'alignment'):build_culaniddesa_dhotaka(json.dumps(b),None)
 def test_prior_and_semantics(self):
    g=json.loads((ROOT/'graph/verified_graph.json').read_text());h=json.loads((ROOT/'graph/needs_review.json').read_text())
    self.assertEqual(digest(prior_graph(g)),'1fe05cb79856212223a31736751e9f5da4296d5fc01308feb243fa79465d71c8')
    self.assertEqual(digest(prior_held(h)),'c71fa25fb5310d706f06f085df1231db38eaa0e31e48f6ea8d449b8f95d290f6')
    self.assertEqual(digest({k:v for k,v in __import__('test_culaniddesa_second_batch').prior_index(json.loads((ROOT/'data/processed/verses.json').read_text())).items() if k not in {'culaniddesa_upasiva','culaniddesa_nanda','culaniddesa_hemaka','culaniddesa_todeyya','culaniddesa_dhotaka'}}),'6ab85a1c407fe34d6eec631b07798b21414abb29094bcf4c88a366f189a9ccef')
    rows={r['id']:r for r in self.result['segments']};rules=FINGERPRINT_RULES['nc-5'];self.assertEqual(len(rules),12)
    es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('nc6.')}
    self.assertEqual({k for k in es if k[3] not in ('mentions','part_of')},set(rules))
    for k,(scope,sha) in rules.items():
      e=es[k];self.assertEqual(fingerprint(rows[k[0]]),sha);self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertTrue(e['editorial_conditions']);self.assertNotIn((k[0],k[2],k[1],k[3]),es)
    expected={('nc6.2#s04','buddha'),('nc6.5#s03','contact'),('nc6.3#s03','sila')}
    self.assertEqual({(e['sutta_ref'],e['target_id']) for e in h if e['sutta_ref'].startswith('nc6.') and e['review_reason'].startswith('reviewed_lexical_sense')},expected)
    self.assertTrue(any(e['sutta_ref']=='nc6.3#s03' and e['target_id']=='buddha' and e['relation_type']=='mentions' for e in g['edges']))
    report=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(report['collections']['nc-5']['mention_telemetry']['canonical_targets_scanned'],281)
