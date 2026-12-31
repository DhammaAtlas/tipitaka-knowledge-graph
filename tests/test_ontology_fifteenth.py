"""Fifteenth ontology: exact prior release projection, bilingual headwords and scoped claims."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint
IDS=set('bias_desire bias_aversion bias_delusion bias_fear sensual_yoke becoming_yoke meritorious_formation demeritorious_formation imperturbable_formation'.split())
CLAIMS={('iti96#s06','sensual_yoke','samsara','conditions'),('iti96#s06','becoming_yoke','samsara','conditions'),('iti96#s03','non_returning','sensual_yoke','contrasts_with'),('iti96#s04','arahant','sensual_yoke','contrasts_with'),('iti96#s04','arahant','becoming_yoke','contrasts_with'),('mnd9.12#s07','kamma','meritorious_formation','described_as'),('mnd9.12#s07','kamma','imperturbable_formation','described_as'),('mnd4.3#s18','punna','meritorious_formation','described_as')}
def pre_fifteenth_graph(g):
    from test_ontology_sixteenth import pre_sixteenth_graph
    g=pre_sixteenth_graph(g)
    old=dict(g)
    old['nodes']=[n for n in g['nodes'] if n['id'] not in IDS and not n['id'].startswith(('mnd13','mnd14','mnd15','mnd16'))]
    old['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','mnd13.','mnd14.','mnd15.','mnd16.'))]
    for f in ('anchors','record_metadata'):old[f]={k:v for k,v in g[f].items() if not k.startswith(('mnd13.','mnd14.','mnd15.','mnd16.'))}
    old['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-13','mnd-14','mnd-15','mnd-16')}
    return old
def prior_held(held):
    from test_ontology_sixteenth import prior_held as pre_sixteenth_held
    held=pre_sixteenth_held(held)
    return [e for e in held if e['source_id'] not in IDS and e['target_id'] not in IDS and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','mnd13.','mnd14.','mnd15.','mnd16.'))]
def digest(x):
    return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()

class FifteenthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.held=json.loads((ROOT/'graph/needs_review.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
    def test_exact_prior_graph_and_quarantine(self):
        self.assertEqual(digest(pre_fifteenth_graph(self.graph)),'6ca9a28f2b5d6c37a97b6ec9b30278711f7cb5cb556fcfc8209d977363493ca4')
        self.assertEqual(digest(prior_held(self.held)),'dafefa1fb2de9d3d5e79ad71e49558fc9ab9b317b213a4171edc48891a52163f')
        self.assertEqual(len(self.graph['anchors']),17355+77+23+55+123+59+151+130+112)
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
    def test_exact_lexical_pairs(self):
        for k in IDS:
            edges=[e for e in self.graph['edges'] if e['relation_type']=='mentions' and e['target_id']==k]
            self.assertTrue(edges,k)
            for e in edges:
                r=self.rows[e['sutta_ref']]
                self.assertEqual(canonical_sides(r,k,CANONICAL_TERMS),(True,True),k)
                self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
        for k in ('bias_desire','bias_aversion','bias_delusion','bias_fear'):
            self.assertEqual({e['sutta_ref'] for e in self.graph['edges'] if e['relation_type']=='mentions' and e['target_id']==k and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','mnd13.','mnd14.','mnd15.','mnd16.'))},{'mnd5.5#s04','mnd9.11#s05','mnd10.14#s05'})
        self.assertEqual(canonical_sides({'pali':'දොසං','sinhala':'ද්වේෂයෙන් අගතියට'},'bias_aversion',CANONICAL_TERMS),(False,True))
        self.assertEqual(canonical_sides({'pali':'අපුඤ්ඤාභිසඞ්ඛාරො','sinhala':'අපුණ්‍යාභිසංස්කාරයත්'},'meritorious_formation',CANONICAL_TERMS),(False,False))
        self.assertEqual(canonical_sides({'pali':'භවයොගෙන','sinhala':'භව ඔඝය'},'becoming_yoke',CANONICAL_TERMS),(True,False))
        self.assertTrue(any(e['target_id']=='demeritorious_formation' and e['sutta_ref']=='mnd9.12#s07' for e in self.held))
    def test_scoped_claims(self):
        es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges']}
        self.assertEqual({k for k in es if k[3]!='mentions' and (k[1] in IDS or k[2] in IDS)},CLAIMS)
        rules={k:v for bucket in FINGERPRINT_RULES.values() for k,v in bucket.items()}
        for k in CLAIMS:
            e=es[k];r=self.rows[k[0]]
            self.assertEqual(rules[k][1],fingerprint(r))
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(e['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),es)
        self.assertIn('both yokes together',es['iti96#s06','sensual_yoke','samsara','conditions']['editorial_scope'])
        self.assertIn('both yokes together',es['iti96#s06','becoming_yoke','samsara','conditions']['editorial_scope'])
