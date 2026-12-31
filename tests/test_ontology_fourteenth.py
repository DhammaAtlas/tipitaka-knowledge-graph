"""Fourteenth ontology: exact prior graph, bilingual attestation, scoped claims."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint

TENDENCIES=set('sensual_lust_tendency aversion_tendency views_tendency doubt_tendency conceit_tendency becoming_lust_tendency ignorance_tendency'.split())
FLOODS=set('sensual_flood becoming_flood views_flood ignorance_flood'.split())
IDS=TENDENCIES|FLOODS
CLAIMS={('mnd4.8#s02','magga',t,'quells') for t in TENDENCIES}|{('mnd7.10#s04','flood',t,'described_as') for t in FLOODS}

def pre_fourteenth_graph(g):
    from test_mahaniddesa_kalahavivada import pre_kalahavivada_graph
    g=pre_kalahavivada_graph(g)
    old=dict(g);old['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
    old['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS]
    return old

class FourteenthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.held=json.loads((ROOT/'graph/needs_review.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
    def test_preserve_all_preceding_graph_and_quarantine(self):
        old=pre_fourteenth_graph(self.graph)
        self.assertEqual(len(old['edges']),30277)
        self.assertEqual(len(old['anchors']),16341)
        self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'bebc5f60275b3fd870af8b7344548416f51e60e93d9c2b7f8f06b57aa62e60fd')
        from test_ontology_fifteenth import prior_held
        held=[e for e in prior_held(self.held) if e['target_id'] not in IDS and not e['sutta_ref'].startswith(('mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))]
        self.assertEqual(len(held),21445)
        self.assertEqual(hashlib.sha256((json.dumps(held,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'80374374a5f962aa1a86eb92189c6f535bbb19ddc9765ac134a33e580856c086')
    def test_attestations_and_quarantine(self):
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
        for k in IDS:
            refs={e['sutta_ref'] for e in self.graph['edges'] if e['relation_type']=='mentions' and e['target_id']==k}
            self.assertIn('mnd4.8#s02' if k in TENDENCIES else 'mnd7.10#s04',refs,k)
            for ref in refs:self.assertEqual(canonical_sides(self.rows[ref],k,CANONICAL_TERMS),(True,True))
        self.assertNotIn('mnd2.1#s14',{e['sutta_ref'] for e in self.graph['edges'] if e['relation_type']=='mentions' and e['target_id']=='becoming_lust_tendency'})
        self.assertNotIn('mnd1.6#s04',{e['sutta_ref'] for e in self.graph['edges'] if e['relation_type']=='mentions' and e['target_id']=='becoming_flood'})
        self.assertEqual(canonical_sides({'pali':'කාමරාගං','sinhala':'කාමරාගානුශය'},'sensual_lust_tendency',CANONICAL_TERMS),(False,True))
        self.assertEqual(canonical_sides({'pali':'ඔඝං','sinhala':'කාමෝඝය'},'sensual_flood',CANONICAL_TERMS),(False,True))
    def test_scoped_semantic_receipts(self):
        es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges']}
        self.assertEqual({k for k in es if k[3]!='mentions' and (k[1] in IDS or k[2] in IDS) and not __import__('test_culaniddesa_second_batch').is_new_ref(k[0]) and not __import__('test_culaniddesa_batch').is_new_ref(k[0])},CLAIMS)
        rules={k:v for pack in FINGERPRINT_RULES.values() for k,v in pack.items()}
        for k in CLAIMS:
            e=es[k];r=self.rows[k[0]]
            self.assertEqual(fingerprint(r),rules[k][1])
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(e['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),es)
