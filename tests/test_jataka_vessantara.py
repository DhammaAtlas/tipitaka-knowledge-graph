"""Pinned Vessantara range alignment, native skipped number, exact old graph preservation."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_jataka import build_jataka_maha_vessantara
from source_ranges import verify_source_ranges
from test_ontology_ninth import historical_graph
class VessantaraTest(unittest.TestCase):
 def setUp(self):
  self.raw=(ROOT/'data/raw/kn-jat-22-10.json').read_bytes()
 def test_scope_and_gap(self):
  self.assertEqual(hashlib.sha256(self.raw).hexdigest(),'ceed9a78a1c97016eb4a7aa881714ac8362e8cc2490ecbf8daa84997586d7ac5')
  r=build_jataka_maha_vessantara(self.raw);rows=r['segments'];book=json.loads(self.raw)
  self.assertEqual((len(rows),r['gatha_rows'],r['range_receipts'],r['editorial_labels_excluded']),(781,793,12,13))
  self.assertEqual((rows[0]['id'],rows[-1]['id']),('jat228.10#s6112','jat228.10#s6905'))
  self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-jat-22-10/0-1','kn-jat-22-10/66-5'))
  self.assertEqual([(x['source_page'],x['source_entry'],x['native_verse_number']) for x in rows if 'source_entries' in x],[(12,5,6261),(12,7,6263),(12,9,6265),(12,11,6267),(15,4,6299),(18,9,6338),(21,5,6369),(22,1,6376),(55,1,6770),(58,7,6813),(58,9,6815),(60,7,6835)])
  self.assertEqual([n for x in rows for n in range(x['native_verse_number'],x.get('native_verse_end',x['native_verse_number'])+1)],[n for n in range(6112,6906) if n!=6792])
  for x in rows:
   p,i=x['source_page'],x['source_entry']
   self.assertEqual(x['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
   expected=book['pages'][p]['pali']['entries'][i]['text']
   if 'source_entries' in x:
    expected+='\n'+book['pages'][p]['pali']['entries'][i+1]['text'];self.assertEqual(x['bjt_anchor_end'],f'kn-jat-22-10/{p}-{i+1}')
    self.assertEqual((len(x['source_entries']['pali']),len(x['source_entries']['sinhala'])),(2,1))
   self.assertEqual(x['pali'],expected)
  self.assertTrue(next(x for x in rows if x['native_verse_number']==6261)['sinhala'].startswith('6261-62. '))
  verify_source_ranges(book,rows)
 def test_alignment_fails_closed(self):
  for p,i,lang,value in [(0,0,'sinh','wrong heading'),(12,6,'sinh','6262. wrong'),(60,7,'sinh','6835. wrong'),(1,3,'sinh','wrong marker'),(66,7,'pali','wrong closure'),(66,9,'sinh','wrong book colophon'),(8,1,'sinh','6211. wrong'),(57,0,'pali','6792. wrong')]:
   j=json.loads(self.raw);j['pages'][p][lang]['entries'][i]['text']=value
   with self.assertRaises(ValueError):build_jataka_maha_vessantara(json.dumps(j))
 def test_new_graph_scope_and_exact_prior_bytes(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());report=json.loads((ROOT/'graph/verification_report.json').read_text());b=report['collections']['jat-22-10']
  self.assertEqual(b['receipt_count'],781);self.assertEqual(b['mention_telemetry']['canonical_targets_scanned'],191)
  self.assertEqual(b['mention_telemetry']['canonical_record_target_pairs'],191*781)
  rows={x['id']:x for x in build_jataka_maha_vessantara(self.raw)['segments']}
  claims=[e for e in g['edges'] if e['sutta_ref'] in rows and e['relation_type'] not in ('mentions','part_of')]
  self.assertEqual(len(claims),10)
  for e in claims:
   self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(rows[e['sutta_ref']]['pali'],rows[e['sutta_ref']]['sinhala']))
   self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertTrue(e['editorial_conditions'])
  self.assertIn(('jat228.10#s6483','good_friendship','conditions','sukha'),{(e['sutta_ref'],e['source_id'],e['relation_type'],e['target_id']) for e in claims})
  self.assertNotIn('jat228.10#s6792',g['anchors'])
  g=historical_graph(g)
  g['nodes']=[n for n in g['nodes'] if not n['id'].startswith('jat228')]
  g['edges']=[e for e in g['edges'] if e['sutta_ref'] not in rows]
  for k in ('anchors','record_metadata'):g[k]={a:v for a,v in g[k].items() if a not in rows}
  g['collections'].pop('jat-22-10')
  self.assertEqual(hashlib.sha256((json.dumps(g,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'3537702413f771a4cfd1eb54dc4a86b32843f72a5293a35e6a768f144d739937')
