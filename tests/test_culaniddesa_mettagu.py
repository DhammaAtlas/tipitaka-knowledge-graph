"""Exact native Mettagū coverage and immutable prior release."""
import unittest,json,sys,hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_culaniddesa_mettagu import build_culaniddesa_mettagu
from extract_graph import FINGERPRINT_RULES,CANONICAL_TERMS
from reviewed_semantics import fingerprint
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
def prior_graph(g):
    g=__import__('test_ontology_twentieth').prior_graph(g)
    return {**g,'nodes':[n for n in g['nodes'] if not n['id'].startswith(('nc7','nc8','nc9','nc10','nc7.','nc8.','nc9.','nc10.','nc5','nc6'))],'edges':[e for e in g['edges'] if not e['sutta_ref'].startswith(('nc5.','nc6.'))],'anchors':{k:v for k,v in g['anchors'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc5.','nc6.'))},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc5.','nc6.'))},'collections':{k:v for k,v in g['collections'].items() if k not in {'nc-4','nc-6','nc-7','nc-8','nc-9','nc-5'}}}
def prior_held(h):
    h=__import__('test_ontology_twentieth').prior_held(h)
    return [e for e in h if not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc5.','nc6.'))]
class MettaguTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.raw=read_raw('kn-nc.json');cls.book=json.loads(cls.raw);cls.result=build_culaniddesa_mettagu(cls.raw,None)
 def test_scope(self):
    rows=self.result['segments'];self.assertEqual(len(rows),123);self.assertEqual([s['segment_count'] for s in self.result['suttas']],[32,7,5,19,7,7,5,4,6,9,14,8]);self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc/66-2','kn-nc/95-3'))
    self.assertEqual(Counter(r['passage_role'] for r in rows),{'root_verse':12,'quoted_verse':15,'exposition':96})
    self.assertTrue(any((r['source_page'],r['source_entry'])==(68,2) for r in rows))
    for r in rows:
      p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertNotIn('source_entries',r)
 def test_mutations(self):
    for p,i,l in [(66,0,'pali'),(68,2,'sinh'),(73,2,'sinh'),(95,4,'sinh')]:
      b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']+='x'
      with self.assertRaisesRegex(ValueError,'alignment'):build_culaniddesa_mettagu(json.dumps(b),None)
 def test_prior_and_semantics(self):
    g=json.loads((ROOT/'graph/verified_graph.json').read_text());h=json.loads((ROOT/'graph/needs_review.json').read_text())
    self.assertEqual(digest(prior_graph(g)),'a5a94481951e6c43f669c79ac1aae090cb46e5b0bec91a2ba5edfe4a1ee6e3d8')
    self.assertEqual(digest(prior_held(h)),'627dfd6e081d5458d52cfd6efe8c13e0d4b696f0bccff0c69274a70881d369d0')
    self.assertEqual(digest({k:v for k,v in __import__('test_culaniddesa_second_batch').prior_index(json.loads((ROOT/'data/processed/verses.json').read_text())).items() if k not in {'culaniddesa_mettagu','culaniddesa_upasiva','culaniddesa_nanda','culaniddesa_hemaka','culaniddesa_todeyya','culaniddesa_dhotaka'}}),'9db8ffdd937fe55153f4f1660b0759bc7ca8bce420aaa7c047d9935805ff8c57')
    rows={r['id']:r for r in self.result['segments']};rules=FINGERPRINT_RULES['nc-4'];self.assertEqual(len(rules),12)
    es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('nc5.')}
    self.assertEqual({k for k in es if k[3] not in ('mentions','part_of')},set(rules))
    for k,(scope,sha) in rules.items():
      e=es[k];self.assertEqual(fingerprint(rows[k[0]]),sha);self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertTrue(e['editorial_conditions']);self.assertNotIn((k[0],k[2],k[1],k[3]),es)
    expected={('nc5.1#s01','metta'),('nc5.1#s12','metta'),('nc5.2#s01','metta'),('nc5.2#s03','metta'),('nc5.5#s01','metta'),('nc5.5#s02','metta'),('nc5.7#s01','metta'),('nc5.7#s02','metta'),('nc5.3#s01','jati')}
    self.assertEqual({(e['sutta_ref'],e['target_id']) for e in h if e['sutta_ref'].startswith('nc5.') and e['review_reason'].startswith('reviewed_lexical_sense')},expected)
    self.assertTrue(any(e['sutta_ref']=='nc5.11#s10' and e['target_id']=='metta' and e['relation_type']=='mentions' for e in g['edges']))
    report=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(report['collections']['nc-4']['mention_telemetry']['canonical_targets_scanned'],281)
