"""New ontology evidence is independently pinned; earlier entire graph and held sets remain exact."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint
IDS=set('gains loss_of_gain reputation disrepute blame praise health illness'.split())
CLAIMS={('mnd15.3#s10',k,'anicca','described_as') for k in IDS-{'health','illness'}}|{('mnd15.4#s02',s,t,'contrasts_with') for s,t in [('loss_of_gain','gains'),('disrepute','reputation'),('blame','praise'),('illness','health')]}
def prior_held(rows):
    rows=__import__('test_ontology_twentieth').prior_held(rows)
    return [e for e in rows if not ({e['source_id'],e['target_id']}&IDS)]
def prior_graph(g):
    g=__import__('test_ontology_twentieth').prior_graph(g)
    return {**g,'nodes':[n for n in g['nodes'] if n['id'] not in IDS],'edges':prior_held(g['edges'])}
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class NineteenthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.g=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.held=json.loads((ROOT/'graph/needs_review.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
    def test_exact_v174_projection(self):
        self.assertEqual(digest(prior_graph(__import__('test_culaniddesa_mettagu').prior_graph(self.g))),'429ac4818d4ffba93b36904f1d4860a4480005d8d3c212d29ae4a49bf888b134')
        self.assertEqual(digest(prior_held(__import__('test_culaniddesa_mettagu').prior_held(self.held))),'aff591698ecba6ef2154e31c385d41f128fe24d5c2f497a3e86d3b459fdcd0b7')
        self.assertEqual(digest({k:v for k,v in __import__('test_culaniddesa_second_batch').prior_index(json.loads((ROOT/'data/processed/verses.json').read_text())).items() if k not in {'culaniddesa_mettagu','culaniddesa_upasiva','culaniddesa_nanda','culaniddesa_hemaka','culaniddesa_todeyya','culaniddesa_dhotaka'}}),'9db8ffdd937fe55153f4f1660b0759bc7ca8bce420aaa7c047d9935805ff8c57')
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
    def test_exact_bilateral_mentions(self):
        for k in IDS:
            edges=[e for e in self.g['edges'] if e['relation_type']=='mentions' and e['target_id']==k]
            self.assertTrue(edges,k)
            for e in edges:
                row=self.rows[e['sutta_ref']]
                self.assertEqual(canonical_sides(row,k,CANONICAL_TERMS),(True,True))
                self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
        for k,p,s,want in [('gains','අලාභො','ලාභය',(False,True)),('loss_of_gain','ලාභො','අලාභය',(False,True)),('reputation','යස්ස','යශස්',(False,True)),('reputation','යසො','',(True,False)),('blame','නිද්දා','නින්දාව',(False,True)),('health','ආරොග්යං','නිරෝග',(True,True)),('illness','ආරොග්යං','ව්යාධිය',(False,True))]:
            self.assertEqual(canonical_sides({'pali':p,'sinhala':s},k,CANONICAL_TERMS),want)
        for ref in ('thag1.117#s02','bv10.10#s32','bv22.24#s34','cp1.1#s10','jat1.122#s122','jat3.16#s404','jat4.32#s635'):
            self.assertTrue(any(e['sutta_ref']==ref and e['target_id']=='reputation' and e['review_reason']=='reviewed_lexical_sense_overlap' for e in self.held))
            self.assertFalse(any(e['sutta_ref']==ref and e['target_id']=='reputation' and e['relation_type']=='mentions' for e in self.g['edges']))
    def test_full_mention_partition(self):
        expected=json.loads((ROOT/'tests/fixtures/ontology_nineteenth_mention_refs.json').read_text())
        observed={status:{k:sorted(e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_held(es) if e['relation_type']=='mentions' and e['target_id']==k and not __import__('test_culaniddesa_second_batch').is_new_ref(e['sutta_ref']) and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc5.','nc6.'))) for k in sorted(IDS)} for status,es in [('verified',self.g['edges']),('quarantined',self.held)]}
        self.assertEqual(observed,expected)
    def test_claims_exact_direction_and_fingerprints(self):
        es={(x['sutta_ref'],x['source_id'],x['target_id'],x['relation_type']):x for x in self.g['edges']}
        self.assertEqual({k for k in es if not __import__('test_culaniddesa_third_batch').is_new_ref(k[0]) and k[3] not in ('mentions','part_of') and ({k[1],k[2]}&IDS)},CLAIMS)
        rules=FINGERPRINT_RULES['mnd-15']
        for k in CLAIMS:
            row=self.rows[k[0]];e=es[k]
            self.assertEqual(rules[k][1],fingerprint(row))
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(e['editorial_conditions']);self.assertNotIn((k[0],k[2],k[1],k[3]),es)
