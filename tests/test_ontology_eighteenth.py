"""Eighteenth ontology expansion: preserve v170 exactly and verify every new claim."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint
IDS=set('resentment denigration rivalry deceit hypocrisy obstinacy contentiousness arrogance'.split())
CLAIMS={('mnd16.3#s08','buddha',k,'quells') for k in IDS}|{('iti5#s04','insight','denigration','quells')}
def prior_held(rows):
    from test_ontology_nineteenth import prior_held as before_nineteenth
    rows=before_nineteenth(rows)
    return [e for e in rows if not ({e['source_id'],e['target_id']}&IDS) and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.'))]
def prior_graph(g):
    from test_ontology_nineteenth import prior_graph as before_nineteenth
    g=before_nineteenth(g)
    return {**g,'nodes':[n for n in g['nodes'] if n['id'] not in IDS and not n['id'].startswith(('nc7','nc8','nc9','nc10','nc7.','nc8.','nc9.','nc10.','nc6','nc5','nc4','nc3'))],'edges':prior_held(g['edges']),'anchors':{k:v for k,v in g['anchors'].items() if not k.startswith(('nc6.','nc5.','nc4.','nc3.'))},'record_metadata':{k:v for k,v in g['record_metadata'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.'))},'collections':{k:v for k,v in g['collections'].items() if k not in {'nc-6','nc-7','nc-8','nc-9','nc-5','nc-4','nc-3','nc-2'}}}
def digest(x):return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class EighteenthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.g=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.held=json.loads((ROOT/'graph/needs_review.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
    def test_exact_v170_projection(self):
        self.assertEqual(digest(prior_graph(self.g)),'3d67a4a6b04ac2f2ded3a42fb2d48e1ae39203b0178c22aa05432a971e20069e')
        self.assertEqual(digest(prior_held(self.held)),'4959f8794f7fce8a9076cf1d5285e0850ddf9c83f11d675e085dade7579feba7')
        self.assertEqual(digest({k:v for k,v in __import__('test_culaniddesa_second_batch').prior_index(json.loads((ROOT/'data/processed/verses.json').read_text())).items() if k not in {'culaniddesa_tissametteyya','culaniddesa_punnaka','culaniddesa_mettagu','culaniddesa_upasiva','culaniddesa_nanda','culaniddesa_hemaka','culaniddesa_todeyya','culaniddesa_dhotaka'}}),'27acfdcedfc7d64b5bbe010baba5afe594869c9081e69749468778dbd6c0cbb8')
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
    def test_attestation_and_negative_context(self):
        for k in IDS:
            edges=[e for e in self.g['edges'] if e['relation_type']=='mentions' and e['target_id']==k]
            self.assertTrue(edges,k)
            for e in edges:
                row=self.rows[e['sutta_ref']]
                self.assertEqual(canonical_sides(row,k,CANONICAL_TERMS),(True,True))
                self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
        for k,p,s,want in [('denigration','මක්ඛිකා','මකු බව',(False,True)),('denigration','මක්ඛො','මකු',(True,False)),('rivalry','පලාසයට්ඨිං','පලාසය',(False,True)),('resentment','උපනාහො','',(True,False)),('rivalry','පළාසො','පලාස',(True,True))]:
            self.assertEqual(canonical_sides({'pali':p,'sinhala':s},k,CANONICAL_TERMS),want)
        for ref in ('bv2#s65','mnd15.3#s02','jat224.6#s5238'):
            self.assertTrue(any(e['sutta_ref']==ref and e['target_id']=='deceit' and e['review_reason']=='reviewed_lexical_sense_overlap' for e in self.held))
            self.assertFalse(any(e['sutta_ref']==ref and e['target_id']=='deceit' and e['relation_type']=='mentions' for e in self.g['edges']))
    def test_full_targeted_mention_partition(self):
        expected=json.loads((ROOT/'tests/fixtures/ontology_eighteenth_mention_refs.json').read_text())
        observed={}
        for status,es in [('verified',self.g['edges']),('quarantined',self.held)]:
            observed[status]={k:sorted(e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_held(es) if e['relation_type']=='mentions' and e['target_id']==k and not __import__('test_culaniddesa_second_batch').is_new_ref(e['sutta_ref']) and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.'))) for k in sorted(IDS)}
        self.assertEqual(observed,expected)
        self.assertEqual(sum(map(len,observed['verified'].values())),186)
        self.assertEqual(sum(map(len,observed['quarantined'].values())),148)
    def test_exact_scoped_directed_claims(self):
        e={(x['sutta_ref'],x['source_id'],x['target_id'],x['relation_type']):x for x in self.g['edges']}
        self.assertEqual({k for k in e if k[3]!='mentions' and ({k[1],k[2]}&IDS)},CLAIMS)
        rules={k:v for p in FINGERPRINT_RULES.values() for k,v in p.items()}
        for k in CLAIMS:
            row=self.rows[k[0]];claim=e[k]
            self.assertEqual(rules[k][1],fingerprint(row))
            self.assertEqual((claim['evidence_quote_pali'],claim['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
            self.assertEqual(claim['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(claim['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),e)
