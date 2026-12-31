"""Independent, bounded ontology-depth regression: explicit semantic scopes, no inverse or unsupported receipts."""
import json,sys,unittest,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from reviewed_semantics import fingerprint
from ingest_bjt import receipt_index
from test_ontology_ninth import historical_graph
class SeventhOntologyTests(unittest.TestCase):
 def test_eight_exact_directed_claims(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text())
  r=receipt_index(json.loads((ROOT/"data/processed/verses.json").read_text()))
  edges={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in g['edges']}
  expected=[('thig101.20#s01','awakening_factors','nibbana','leads_to'),('thig106.3#s10','eightfold_path','nibbana','leads_to'),('thag6.8#s05','eightfold_path','dukkha','quells'),('ud4.1#s08','sila','vimutti','conditions'),('ud4.1#s10','energy','vimutti','conditions'),('ud4.1#s11','panna','vimutti','conditions'),('ud4.1#s14','good_friendship','energy','conditions'),('ud4.1#s15','good_friendship','panna','conditions')]
  for ref,src,dst,rel in expected:
   e=edges[ref,src,dst,rel];self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertEqual(e['status'],'verified')
   self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r[ref]['pali'],r[ref]['sinhala']))
   self.assertTrue(e['editorial_conditions']);self.assertNotIn((ref,dst,src,rel),edges)

 def test_exact_new_headword_receipts_and_quarantine(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());report=json.loads((ROOT/'graph/verification_report.json').read_text())
  accepted={(e['sutta_ref'],e['target_id']) for e in g['edges'] if e['relation_type']=='mentions' and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','jat225.','jat226.','jat227.','mnd1.','mnd2.','mnd3.','mnd4.','mnd5.','mnd6.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
  data=[{'id': 'ahirika', 'matched': 5, 'excluded': [], 'scope': 'Moral shamelessness, not a mere epithet of an unpleasant spouse or companion.', 'representative': 'dhp244', 'name_sinhala': 'පවට ලජ්ජා නැති බව', 'name_pali': 'අහිරික', 'roman': 'ahirika'}, {'id': 'anottappa', 'matched': 5, 'excluded': [], 'scope': 'Moral heedlessness about wrongdoing, not absence of ordinary fear.', 'representative': 'iti40#s02', 'name_sinhala': 'පවට බිය නැති බව', 'name_pali': 'අනොත්තප්ප', 'roman': 'anottappa'}, {'id': 'unwholesome_roots', 'matched': 1, 'excluded': [], 'scope': 'Named roots of unwholesome conduct; distinct from the existing broad akusala concept.', 'representative': 'iti50#s02', 'name_sinhala': 'අකුසල මූල', 'name_pali': 'අකුසලමූල', 'roman': 'akusalamūla'}, {'id': 'wholesome_roots', 'matched': 1, 'excluded': [], 'scope': 'Named wholesome root in singular instrumental; do not infer an enumerated three-root list without explicit source.', 'representative': 'vv7.7#s21', 'name_sinhala': 'කුසල මූල', 'name_pali': 'කුසලමූල', 'roman': 'kusalamūla'}, {'id': 'generosity', 'matched': 12, 'excluded': [], 'scope': 'Cāga quality of generosity/relinquishment, distinct from dāna giving. Exclude proper-name Cāgamma.', 'representative': 'ud5.3#s11', 'name_sinhala': 'ත්\u200dයාගය', 'name_pali': 'චාග', 'roman': 'cāga'}, {'id': 'determination', 'matched': 3, 'excluded': [], 'scope': 'Explicit determination/perfection of determination only; no etymological guess.', 'representative': 'bv2#s151', 'name_sinhala': 'අධිෂ්ඨානය', 'name_pali': 'අධිට්ඨාන', 'roman': 'adhiṭṭhāna'}, {'id': 'gratitude', 'matched': 6, 'excluded': [], 'scope': 'Only paired positive gratitude, not negated or antonymic gloss.', 'representative': 'snp2.4#s09', 'name_sinhala': 'කළගුණ දන්නා බව', 'name_pali': 'කතඤ්ඤුතා', 'roman': 'kataññutā'}, {'id': 'contentment', 'matched': 11, 'excluded': [], 'scope': 'Contentment with what is obtained; not transient joy or named palace.', 'representative': 'ud4.1#s09', 'name_sinhala': 'ලද දැයින් සතුටු වීම', 'name_pali': 'සන්තුට්ඨි', 'roman': 'santuṭṭhi'}, {'id': 'patimokkha', 'matched': 14, 'excluded': [], 'scope': 'Named monastic rule/discipline, not generic virtue or training precepts.', 'representative': 'dhp185', 'name_sinhala': 'ප්\u200dරාතිමෝක්ෂය', 'name_pali': 'පාතිමොක්ඛ', 'roman': 'pātimokkha'}, {'id': 'immeasurables', 'matched': 2, 'excluded': [], 'scope': 'Exact appamaññā source; thag6.2 Sinhala gloss names brahmavihāras, but avoid merging distinct Pāli lexical headwords or four-factor inference solely from single mettā context.', 'representative': 'snp3.5#s25', 'name_sinhala': 'අප්\u200dරමාණ්\u200dයය', 'name_pali': 'අප්පමඤ්ඤා', 'roman': 'appamaññā'}, {'id': 'learnedness', 'matched': 5, 'excluded': [], 'scope': 'Explicit bāhusacca, not every ordinary act of hearing; do not expand to bahussuta until individually reviewed.', 'representative': 'dhp271', 'name_sinhala': 'බහුශ්\u200dරැතභාවය', 'name_pali': 'බාහුසච්ච', 'roman': 'bāhusacca'}, {'id': 'uposatha_observance', 'matched': 33, 'excluded': [], 'scope': 'Actual observance or formal communal act, not calendar-date mention; keep only exact paired practice phrases.', 'representative': 'ud5.5#s04', 'name_sinhala': 'පෙහෙවස්', 'name_pali': 'උපොසථ', 'roman': 'uposatha'}]
  for e in data:
   self.assertIn((e['representative'],e['id']),accepted)
   self.assertEqual(sum(t==e['id'] for _,t in accepted),e['matched'])
   self.assertTrue(all((ref,e['id']) not in accepted for ref in e['excluded']))
  self.assertEqual(report['node_tiers']['canonical'],281)

 def test_all_prior_receipts_and_edges_reconstruct_exact_previous_graph(self):
  g=historical_graph(json.loads((ROOT/'graph/verified_graph.json').read_text()))
  later={k for k,v in g['record_metadata'].items() if v['collection'] in ('jat-22-7','jat-22-8','jat-22-9','jat-22-10')}
  self.assertEqual(len(later),1603)
  g['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('jat225','jat226','jat227','jat228'))]
  g['edges']=[e for e in g['edges'] if e['sutta_ref'] not in later]
  g['anchors']={k:v for k,v in g['anchors'].items() if k not in later}
  g['record_metadata']={k:v for k,v in g['record_metadata'].items() if k not in later}
  g['collections'].pop('jat-22-7');g['collections'].pop('jat-22-8');g['collections'].pop('jat-22-9');g['collections'].pop('jat-22-10')
  added={'ahirika','anottappa','unwholesome_roots','wholesome_roots','generosity','determination','gratitude','contentment','patimokkha','immeasurables','learnedness','uposatha_observance'}
  extra={('thig101.20#s01','awakening_factors','nibbana','leads_to'),('thig106.3#s10','eightfold_path','nibbana','leads_to'),('thag6.8#s05','eightfold_path','dukkha','quells'),('ud4.1#s08','sila','vimutti','conditions'),('ud4.1#s10','energy','vimutti','conditions'),('ud4.1#s11','panna','vimutti','conditions'),('ud4.1#s14','good_friendship','energy','conditions'),('ud4.1#s15','good_friendship','panna','conditions')}
  added |= {'wise_attention','unwise_attention','mental_proliferation','non_proliferation','spiritual_urgency','seclusion','knowledge_vision','brahmavihara','ending_taints','sensual_craving','craving_for_becoming','craving_non_becoming'}
  g['nodes']=[n for n in g['nodes'] if n['id'] not in added]
  g['edges']=[e for e in g['edges'] if e['target_id'] not in added and e['source_id'] not in added and (e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']) not in extra]
  self.assertEqual(len(g['edges']),25283);self.assertEqual(len(g['anchors']),14031);self.assertEqual(len(g['collections']),86)
  # Sort the JSON object keys deterministically so comparison is insensitive only to mapping-key order.
  digest=hashlib.sha256(json.dumps(g,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode()).hexdigest()
  self.assertEqual(digest,'57faf8d29c853b294689a323d54d2ea577842905eaa06043cacb8e5b7d24ebb7')
