"""Independent native boundary, bilingual source and previous-release preservation checks."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_culaniddesa_punnaka import build_culaniddesa_punnaka
from extract_graph import FINGERPRINT_RULES,CANONICAL_TERMS
from reviewed_semantics import fingerprint
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
def prior_graph(g):
    from test_ontology_nineteenth import prior_graph as before_nineteenth
    g=before_nineteenth(g)
    return {**g,'nodes':[n for n in g['nodes'] if not n['id'].startswith(('nc7','nc8','nc9','nc10','nc7.','nc8.','nc9.','nc10.','nc4','nc5','nc6'))],'edges':[e for e in g['edges'] if not e['sutta_ref'].startswith(('nc4.','nc5.','nc6.'))],'anchors':{k:v for k,v in g['anchors'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc4.','nc5.','nc6.'))},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc4.','nc5.','nc6.'))},'collections':{k:v for k,v in g['collections'].items() if k not in {'nc-3','nc-4','nc-6','nc-7','nc-8','nc-9','nc-5'}}}
class PunnakaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.raw=read_raw('kn-nc.json');cls.book=json.loads(cls.raw);cls.result=build_culaniddesa_punnaka(cls.raw,None)
 def test_scope(self):
    rows=self.result['segments'];self.assertEqual(len(rows),55);self.assertEqual([s['segment_count'] for s in self.result['suttas']],[16,7,4,10,6,12]);self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc/50-2','kn-nc/65-3'))
    for r in rows:
      p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertNotIn('source_entries',r)
 def test_mutations(self):
    for p,i,l in [(50,0,'pali'),(51,2,'sinh'),(63,2,'pali'),(66,0,'sinh')]:
      b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']+='x'
      with self.assertRaisesRegex(ValueError,'alignment'):build_culaniddesa_punnaka(json.dumps(b),None)
 def test_prior_and_semantics(self):
    g=json.loads((ROOT/'graph/verified_graph.json').read_text());h=json.loads((ROOT/'graph/needs_review.json').read_text())
    self.assertEqual(digest(prior_graph(g)),'f31a6caa8ccf242c7d6b9774de809ac5e9fe33e8b024f92dd5faa7fcae3dcafe')
    self.assertEqual(digest([e for e in __import__('test_ontology_nineteenth').prior_held(h) if not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc4.','nc5.','nc6.'))]),'99825a8d84c8dc24d79e485b517e9603cabbec674bec227a256632e7c35382f0')
    self.assertEqual(digest({k:v for k,v in __import__('test_culaniddesa_second_batch').prior_index(json.loads((ROOT/'data/processed/verses.json').read_text())).items() if k not in {'culaniddesa_punnaka','culaniddesa_mettagu','culaniddesa_upasiva','culaniddesa_nanda','culaniddesa_hemaka','culaniddesa_todeyya','culaniddesa_dhotaka'}}),'e21d9571f0d5065eee0e04f48c07739e10f5f58e38300eaebfb60fd33a4347b2')
    rows={r['id']:r for r in self.result['segments']};rules=FINGERPRINT_RULES['nc-3'];self.assertEqual(len(rules),16)
    es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('nc4.')}
    self.assertEqual({k for k in es if k[3] not in ('mentions','part_of')},set(rules))
    for k,(scope,sha) in rules.items():
      e=es[k];self.assertEqual(fingerprint(rows[k[0]]),sha);self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertTrue(e['editorial_conditions']);self.assertNotIn((k[0],k[2],k[1],k[3]),es)
    self.assertEqual([(e['sutta_ref'],e['target_id']) for e in h if e['sutta_ref'].startswith('nc4.') and e.get('review_reason')=='reviewed_lexical_sense_overlap'],[('nc4.4#s05','jati')])
    report=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(report['collections']['nc-3']['mention_telemetry']['canonical_targets_scanned'],281)
