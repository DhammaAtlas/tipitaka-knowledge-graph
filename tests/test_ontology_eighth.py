"""Eighth headword expansion: exact prior graph and paired receipts remain intact."""
import json,hashlib,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,mention_sides
from reviewed_lexicon import canonical_sides
from ontology_headwords import SENSE_OVERLAP
IDS = {'non_proliferation', 'craving_non_becoming', 'spiritual_urgency', 'brahmavihara', 'wise_attention', 'sensual_craving', 'mental_proliferation', 'ending_taints', 'craving_for_becoming', 'unwise_attention', 'seclusion', 'knowledge_vision'}
EXPECTED = {'wise_attention': ['iti16#s02', 'iti16#s04', 'thag4.1#s03', 'thag4.2#s03', 'thag4.9#s03', 'thag5.1#s04', 'thag6.6#s05', 'thag7.1#s06'], 'unwise_attention': ['thag2.19#s01', 'thig103.3#s01'], 'mental_proliferation': ['dhp195', 'dhp254', 'ud7.7#s01', 'ud7.7#s02', 'ud7.7#s03', 'snp1.1#s08', 'snp3.6#s30', 'snp4.11#s13', 'snp4.14#s02', 'thag9.1#s02', 'thag30.2#s09', 'thag30.2#s10', 'pv4.1#s34'], 'non_proliferation': ['dhp254'], 'spiritual_urgency': ['snp4.15#s01', 'thag2.39#s02', 'thag6.1#s02', 'thag8.3#s01', 'thag20.4#s23', 'thig102.1#s02', 'thig103.6#s03', 'thig106.2#s08', 'pv4.1#s51', 'cp3.1#s240', 'jat15.11#s2640'], 'seclusion': ['dhp75', 'dhp87', 'dhp205', 'ud2.1#s05', 'ud4.1#s09', 'ud4.1#s13', 'ud4.5#s08', 'iti38#s02', 'iti38#s03', 'iti38#s05', 'snp2.3#s05', 'snp3.4#s24', 'snp4.2#s01', 'snp4.7#s01', 'snp4.7#s09', 'snp4.10#s04', 'snp4.14#s01', 'thag1.23#s01', 'thag1.27#s01', 'thag1.85#s01', 'thag1.110#s01', 'thag3.5#s03', 'thag11.1#s01', 'thag11.1#s02', 'thag13.1#s09', 'thag14.2#s11', 'thag16.2#s07', 'thag20.9#s08', 'thag20.10#s06', 'thag20.10#s11', 'thag70.1#s39', 'thig102.7#s01', 'bv3.1#s11', 'jat1.61#s61', 'jat5.13#s781', 'jat222.4#s4756'], 'knowledge_vision': ['thag2.26#s01', 'thag6.4#s03'], 'brahmavihara': ['thag14.1#s05'], 'ending_taints': ['dhp272', 'iti58#s05', 'iti96#s07', 'iti96#s08', 'thag1.116#s01', 'thag1.120#s01', 'thag2.1#s02', 'thag2.49#s02', 'thag6.14#s06', 'thag10.2#s07', 'thag20.4#s23', 'thag20.8#s25', 'thag20.10#s05', 'thig103.1#s05', 'thig106.4#s05'], 'sensual_craving': ['iti58#s02', 'thig104.3#s02'], 'craving_for_becoming': ['ud3.10#s10', 'ud4.9#s04', 'iti49#s10', 'iti58#s02', 'snp3.12#s36', 'thag5.6#s05', 'thig106.13#s11'], 'craving_non_becoming': ['iti58#s02']}
CLAIMS = [('iti16#s02', 'wise_attention', 'akusala', 'quells'), ('iti16#s02', 'wise_attention', 'kusala', 'leads_to'), ('thig103.3#s01', 'unwise_attention', 'sensual_lust', 'conditions'), ('ud3.10#s10', 'panna', 'craving_for_becoming', 'quells'), ('snp4.7#s09', 'seclusion', 'nibbana', 'conditions'), ('thag30.2#s09', 'mental_proliferation', 'nibbana', 'hinders')]
from test_ontology_ninth import historical_graph
class EighthOntologyTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
  cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
  cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
 def test_baseline_preservation(self):
  g=historical_graph(self.graph)
  # Restrict to the historical ontology-release corpus; do not discard its assertions.
  later={k for k,v in g['record_metadata'].items() if v['collection'] in ('jat-22-9','jat-22-10')}
  self.assertEqual(len(later),1091)
  g['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('jat227','jat228'))]
  g['edges']=[e for e in g['edges'] if e['sutta_ref'] not in later]
  g['anchors']={k:v for k,v in g['anchors'].items() if k not in later}
  g['record_metadata']={k:v for k,v in g['record_metadata'].items() if k not in later}
  g['collections']={k:v for k,v in g['collections'].items() if k not in ('jat-22-9','jat-22-10')}
  g['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
  g['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS]
  self.assertEqual(len(g['edges']),26115)
  self.assertEqual(len(g['anchors']),14543)
  self.assertEqual(hashlib.sha256((json.dumps(g,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'e342d66bed8b4b95c85b4b6406494b732829dd6b3904a95971a0defd399c97bf')
 def test_new_mentions_exact_and_canonical_scan(self):
  self.assertEqual(len(CANONICAL_TERMS),281)
  self.assertEqual(self.report['total_exact_receipts'],17355+77+23+55+123+59+151+130+112)
  self.assertEqual(self.report['node_tiers'],{'canonical':281,'contextual_phrase':82})
  for pack in self.report['collections'].values():
   self.assertEqual(pack['mention_telemetry']['canonical_targets_scanned'],281)
  for k,refs in EXPECTED.items():
   actual={e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_graph(self.graph)['edges'] if e['relation_type']=='mentions' and e['target_id']==k and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','jat227.','jat228.','mnd1.','mnd2.','mnd3.','mnd4.','mnd5.','mnd6.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
   self.assertEqual(actual,set(refs),k)
   for ref in refs:
    self.assertEqual(canonical_sides(self.rows[ref],k,CANONICAL_TERMS),(True,True))
  self.assertNotIn('vv5.2#s21',EXPECTED['mental_proliferation'])
  self.assertNotIn('pv4.4#s19',EXPECTED['mental_proliferation'])
  for ref in ('vv4.12#s13','thig106.4#s01','thag2.27#s01','cp1.7#s46','jat15.5#s2454'):
   self.assertIn((ref,'spiritual_urgency'),SENSE_OVERLAP)
   self.assertNotIn(ref,EXPECTED['spiritual_urgency'])
  self.assertEqual(mention_sides('dhp',{'id':'fixture','pali':'විභවතණ්හා','sinhala':'විභවතෘෂ්ණාය'},'craving_for_becoming'),(False,False))
  self.assertFalse(mention_sides('dhp',{'id':'fixture','pali':'යොනිසො','sinhala':'යෝනිසෝමනසිකාරය'},'wise_attention')[0])
 def test_directed_claim_receipts(self):
  edges={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges']}
  for key in CLAIMS:
   e=edges[key];row=self.rows[key[0]]
   self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
   self.assertEqual(e['status'],'verified')
   self.assertEqual(e['evidence_quote_pali'],row['pali'])
   self.assertEqual(e['evidence_quote_sinhala'],row['sinhala'])
   self.assertTrue(e['editorial_conditions'])
   self.assertNotIn((key[0],key[2],key[1],key[3]),edges)
