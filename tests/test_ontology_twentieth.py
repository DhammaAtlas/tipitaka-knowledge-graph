"""All previous graph and held evidence remains exact; new targets are bilateral."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint
CRAVINGS=set('visual_form_craving sound_craving odour_craving taste_craving tactile_craving mental_object_craving'.split())
SEEKINGS=set('sensual_seeking becoming_seeking holy_life_seeking'.split())
IDS=CRAVINGS|SEEKINGS|{'three_seekings'}
CLAIMS={('mnd2.5#s04','tanha',k,'described_as') for k in CRAVINGS}|{('iti54#s02','three_seekings',k,'described_as') for k in SEEKINGS}
def prior_held(rows):
    from test_culaniddesa_batch import prior_held as before_batch
    return [e for e in before_batch(rows) if not ({e['source_id'],e['target_id']}&IDS)]
def prior_graph(g):
    from test_culaniddesa_batch import prior_graph as before_batch
    g=before_batch(g)
    return {**g,'nodes':[n for n in g['nodes'] if n['id'] not in IDS],'edges':prior_held(g['edges'])}
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class TwentiethOntologyTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
    cls.g=json.loads((ROOT/'graph/verified_graph.json').read_text())
    cls.held=json.loads((ROOT/'graph/needs_review.json').read_text())
    cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
    cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
 def test_exact_prior_projection(self):
    self.assertEqual(digest(prior_graph(self.g)),'54f567e13a8bfdf9a3bc0fb980509b16faa4855c261ef1db7babd275c6768e64')
    self.assertEqual(digest(prior_held(self.held)),'75e0fead045f7bd30003601f631f85669f5e9d79b5d4a910139812cf4341cffb')
    self.assertEqual(digest(__import__('test_culaniddesa_batch').prior_index(json.loads((ROOT/'data/processed/verses.json').read_text()))),'ff8998feaf9150eae3fb49a72d5e2ae67b0d3957ea1995aaf8764b50ef9f59c8')
    self.assertEqual(len(CANONICAL_TERMS),281)
    self.assertTrue(all(x['mention_telemetry']['canonical_targets_scanned']==281 for x in self.report['collections'].values()))
 def test_bilateral_and_negative_controls(self):
    for node in IDS:
      edges=[e for e in self.g['edges'] if e['relation_type']=='mentions' and e['target_id']==node]
      self.assertTrue(edges,node)
      for e in edges:
        row=self.rows[e['sutta_ref']]
        self.assertEqual(canonical_sides(row,node,CANONICAL_TERMS),(True,True))
        self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
    for node,p,s in [('visual_form_craving','අරූපතණ්හා','රූපතෘෂ්ණාව'),('sensual_seeking','කාමතණ්හා','කාමය සෙවීමය'),('three_seekings','එසනා','සෙවීම් තුණෙකි')]:
      self.assertEqual(canonical_sides({'pali':p,'sinhala':s},node,CANONICAL_TERMS),(False,True))
 def test_exact_semantic_allowlist(self):
    es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.g['edges']}
    self.assertEqual({k for k in es if k[3] not in ('mentions','part_of') and ({k[1],k[2]}&IDS) and not __import__('test_culaniddesa_batch').is_new_ref(k[0])},CLAIMS)
    for k in CLAIMS:
      e=es[k];row=self.rows[k[0]];rule=FINGERPRINT_RULES['iti' if k[0].startswith('iti') else 'mnd-2'][k]
      self.assertEqual(rule[1],fingerprint(row));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint');self.assertTrue(e['editorial_conditions']);self.assertNotIn((k[0],k[2],k[1],k[3]),es)
 def test_full_mention_partition(self):
    expected=json.loads((ROOT/'tests/fixtures/ontology_twentieth_mention_refs.json').read_text())
    observed={status:{k:sorted(e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_held(es) if e['relation_type']=='mentions' and e['target_id']==k and not __import__('test_culaniddesa_second_batch').is_new_ref(e['sutta_ref']) and not __import__('test_culaniddesa_batch').is_new_ref(e['sutta_ref'])) for k in sorted(IDS)} for status,es in [('verified',self.g['edges']),('quarantined',self.held)]}
    self.assertEqual(observed,expected)
    self.assertEqual(sum(map(len,observed['verified'].values())),66)
    self.assertEqual(sum(map(len,observed['quarantined'].values())),17)
