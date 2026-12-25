"""Ummagga pinned range alignment, native source scope and exact checked graph."""
import json,hashlib,unittest,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_jataka import build_jataka_maha_ummagga
from source_ranges import verify_source_ranges
from test_ontology_ninth import historical_graph
class UmmaggaTest(unittest.TestCase):
 def setUp(self):
  self.raw=(ROOT/'data/raw/kn-jat-22-6.json').read_bytes()
 def test_scope_and_native_pairs(self):
  r=build_jataka_maha_ummagga(self.raw);rows=r['segments'];book=json.loads(self.raw)
  self.assertEqual((len(rows),r['gatha_rows'],r['range_receipts'],r['editorial_labels_excluded']),(310,313,3,14))
  self.assertEqual((rows[0]['id'],rows[-1]['id']),('jat227.9#s5799','jat227.9#s6111'))
  self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-jat-22-6/73-1','kn-jat-22-6/102-10'))
  self.assertEqual([(x['source_page'],x['source_entry'],x['native_verse_number']) for x in rows if 'source_entries' in x],[(76,4,5826),(100,2,6082),(101,0,6091)])
  self.assertEqual([n for x in rows for n in range(x['native_verse_number'],x.get('native_verse_end',x['native_verse_number'])+1)],list(range(5799,6112)))
  for x in rows:
   p,i=x['source_page'],x['source_entry'];self.assertEqual(x['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
   expected=book['pages'][p]['pali']['entries'][i]['text']
   if 'source_entries' in x:
    expected+='\n'+book['pages'][p]['pali']['entries'][i+1]['text']
    self.assertEqual(x['bjt_anchor_end'],f'kn-jat-22-6/{p}-{i+1}')
    self.assertEqual((len(x['source_entries']['pali']),len(x['source_entries']['sinhala'])),(2,1))
   self.assertEqual(x['pali'],expected)
  self.assertEqual(next(x for x in rows if x['native_verse_number']==5848)['sinhala'][:5],'5848.')
  verify_source_ranges(book,rows)
 def test_alignment_fails_closed(self):
  for p,i,lang,value in [(72,8,'pali','wrong prior closure'),(73,0,'sinh','wrong title'),(76,5,'sinh','5827. wrong'),(100,2,'sinh','6082. wrong'),(101,1,'sinh','6092. wrong'),(73,5,'sinh','wrong marker'),(79,6,'sinh','5848. wrong'),(102,11,'pali','wrong closure')]:
   j=json.loads(self.raw);j['pages'][p][lang]['entries'][i]['text']=value
   with self.assertRaises(ValueError):build_jataka_maha_ummagga(json.dumps(j))
 def test_graph_scope_and_exact_prior_bytes(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());report=json.loads((ROOT/'graph/verification_report.json').read_text());b=report['collections']['jat-22-9']
  self.assertEqual((b['receipt_count'],b['lexical_mentions'],b['semantic']['edges_with_receipts'],b['verified_edges'],b['needs_review_edges']),(310,127,10,448,324))
  self.assertEqual(b['mention_telemetry']['canonical_targets_scanned'],167)
  self.assertEqual(b['mention_telemetry']['canonical_record_target_pairs'],167*310)
  rows={x['id']:x for x in build_jataka_maha_ummagga(self.raw)['segments']}
  claims=[e for e in g['edges'] if e['sutta_ref'] in rows and e['relation_type'] not in ('mentions','part_of')]
  self.assertEqual(len(claims),10)
  for e in claims:
   self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(rows[e['sutta_ref']]['pali'],rows[e['sutta_ref']]['sinhala']))
   self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertTrue(e['editorial_conditions'])
  self.assertIn(('jat227.9#s5849','pandita','restrains','akusala'),{(e['sutta_ref'],e['source_id'],e['relation_type'],e['target_id']) for e in claims})
  self.assertNotIn('jat227.9#s5925',{e['sutta_ref'] for e in claims})
  accepted={(e['sutta_ref'],e['target_id']) for e in g['edges'] if e['relation_type']=='mentions'}
  for v,term in [(5836,'buddha'),(5838,'magga'),(5849,'dhamma'),(5850,'dhamma'),(5852,'dhamma'),(5852,'doubt'),(5969,'sukha')]:
   self.assertNotIn((f'jat227.9#s{v}',term),accepted)
  g=historical_graph(g)
  later={k for k,v in g['record_metadata'].items() if v['collection'] in ('jat-22-9','jat-22-10')}
  g['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('jat227','jat228'))]
  g['edges']=[e for e in g['edges'] if e['sutta_ref'] not in later]
  for k in ('anchors','record_metadata'):g[k]={a:v for a,v in g[k].items() if a not in later}
  g['collections'].pop('jat-22-9');g['collections'].pop('jat-22-10')
  self.assertEqual(hashlib.sha256((json.dumps(g,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'c8cfae7dd86ee9d3a6c293b8ca180ba18d1c92cd7aa4d40e2b9a37b916a30dc1')
