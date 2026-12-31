"""Preserve all earlier receipts and edges; independently replay the new chapter."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_culaniddesa_tissametteyya import build_culaniddesa_tissametteyya
from source_ranges import verify_source_ranges
from extract_graph import FINGERPRINT_RULES,CANONICAL_TERMS
from reviewed_semantics import fingerprint
from ontology_headwords import SENSE_OVERLAP
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
def prior_graph(g):
    from test_ontology_nineteenth import prior_graph as before_nineteenth
    g=before_nineteenth(g)
    return {**g,'nodes':[n for n in g['nodes'] if not n['id'].startswith(('nc7','nc8','nc9','nc10','nc7.','nc8.','nc9.','nc10.','nc6','nc5','nc4','nc3'))],'edges':[e for e in g['edges'] if not e['sutta_ref'].startswith(('nc6.','nc5.','nc4.','nc3.'))],'anchors':{k:v for k,v in g['anchors'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.'))},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.'))},'collections':{k:v for k,v in g['collections'].items() if k not in {'nc-6','nc-7','nc-8','nc-9','nc-5','nc-4','nc-3','nc-2'}}}
class TissametteyyaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.raw=read_raw('kn-nc.json');cls.book=json.loads(cls.raw);cls.result=build_culaniddesa_tissametteyya(cls.raw,None)
 def test_scope(self):
    rows=self.result['segments'];self.assertEqual(len(rows),23);self.assertEqual([s['segment_count'] for s in self.result['suttas']],[8,8,7]);self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-nc/44-2','kn-nc/49-4'))
    verify_source_ranges(self.book,rows)
    ranges=[r for r in rows if 'source_entries'in r];self.assertEqual([(r['id'],r['bjt_anchor'],r['bjt_anchor_end']) for r in ranges],[('nc3.3#s05','kn-nc/48-2','kn-nc/49-0')])
    for r in rows:
      if 'source_entries'in r:continue
      p,i=r['source_page'],r['source_entry'];self.assertEqual(r['pali'],self.book['pages'][p]['pali']['entries'][i]['text']);self.assertEqual(r['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text'])
 def test_mutations(self):
    for p,i,l in [(44,0,'pali'),(48,2,'sinh'),(49,0,'pali'),(50,0,'sinh')]:
      b=json.loads(self.raw);b['pages'][p][l]['entries'][i]['text']+='x'
      with self.assertRaisesRegex(ValueError,'alignment'):build_culaniddesa_tissametteyya(json.dumps(b),None)
 def test_prior_and_semantics(self):
    g=json.loads((ROOT/'graph/verified_graph.json').read_text());h=json.loads((ROOT/'graph/needs_review.json').read_text())
    self.assertEqual(digest(prior_graph(g)),'e47aece32b70e329cd4b06cab53faee57a4accf9679762980043af9507ce2785')
    self.assertEqual(digest([e for e in __import__('test_ontology_nineteenth').prior_held(h) if not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.'))]),'faf1f5c24d9c7c0518530532d010e0f927bc5f35f83b724e268c989f32aced78')
    rows={r['id']:r for r in self.result['segments']};rules=FINGERPRINT_RULES['nc-2'];self.assertEqual(len(rules),14)
    es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges'] if e['sutta_ref'].startswith('nc3.')}
    self.assertEqual({k for k in es if k[3] not in ('mentions','part_of')},set(rules))
    for k,(scope,sha) in rules.items():
      e=es[k];self.assertEqual(fingerprint(rows[k[0]]),sha);self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertIn(k[1],CANONICAL_TERMS);self.assertIn(k[2],CANONICAL_TERMS);self.assertTrue(e['editorial_conditions']);self.assertNotIn((k[0],k[2],k[1],k[3]),es)
    report=json.loads((ROOT/'graph/verification_report.json').read_text());self.assertEqual(report['collections']['nc-2']['mention_telemetry']['canonical_targets_scanned'],281)
    overlaps={k:v for k,v in SENSE_OVERLAP.items() if k[0].startswith('nc3.')};self.assertEqual(len(overlaps),4)
    self.assertEqual({(e['sutta_ref'],e['target_id']):e['review_reason'] for e in h if (e['sutta_ref'],e['target_id']) in overlaps},overlaps)
