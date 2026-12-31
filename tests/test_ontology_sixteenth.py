"""Sixteenth ontology: strict whole phrases and the exact v162 graph projection."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint
FULL=set('full_understanding_known full_understanding_investigation full_understanding_abandonment'.split())
BAD=set('sensual_thought ill_will_thought harmful_thought'.split())
GOOD=set('renunciation_thought non_ill_will_thought non_harming_thought'.split())
IDS=FULL|BAD|GOOD
CLAIMS={('mnd2.7#s04','full_understanding',k,'described_as') for k in FULL}|{('ud4.1#s05',k,'akusala','described_as') for k in BAD}|{('iti87#s06',k,'nibbana','leads_to') for k in GOOD}
def pre_sixteenth_graph(g):
    from test_ontology_seventeenth import pre_seventeenth_graph
    g=pre_seventeenth_graph(g)
    from test_mahaniddesa_attadanda import pre_attadanda_graph
    g=pre_attadanda_graph(g)
    old=dict(g)
    old['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
    old['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS]
    return old
def prior_held(held):
    from test_ontology_seventeenth import prior_held as pre_seventeenth_held
    held=pre_seventeenth_held(held)
    return [e for e in held if not e['sutta_ref'].startswith(('mnd15.','mnd16.')) and e['source_id'] not in IDS and e['target_id'] not in IDS]
def digest(x):
    return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class SixteenthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.g=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.held=json.loads((ROOT/'graph/needs_review.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
    def test_exact_prior_graph_and_full_inventory(self):
        self.assertEqual(digest(pre_sixteenth_graph(self.g)),'46c7542a0b34ec1165d90c360da8cc8cb64101b6bfe254c4feff01cf7305cc04')
        self.assertEqual(digest(prior_held(self.held)),'0658d0f875be5fa607b858bce221fcecc46c38523d4184fa62bea2fdd9d09bf8')
        self.assertEqual(len(self.g['anchors']),17355+77+23+55+123+59+151+130+112)
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertEqual(len(self.report['collections']),107+1+1+1+1+1+4+4+3)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
    def test_bilingual_pairs_and_negation_controls(self):
        for k in IDS:
            edges=[e for e in self.g['edges'] if e['target_id']==k and e['relation_type']=='mentions']
            self.assertTrue(edges,k)
            for e in edges:
                row=self.rows[e['sutta_ref']]
                self.assertEqual(canonical_sides(row,k,CANONICAL_TERMS),(True,True))
                self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
        for k,p,s,want in [
            ('ill_will_thought','බ්යාපාදො','ව්යාපාදවිතර්කයෙක්',(False,True)),
            ('ill_will_thought','අබ්යාපාදවිතක්කො','ව්යාපාදවිතර්කයෙක්',(False,True)),
            ('harmful_thought','අවිහිංසාවිතක්කො','අවිහිංසා විතර්කය',(False,False)),
            ('non_harming_thought','විහිංසාවිතක්කො','අවිහිංසා විතර්කය',(False,True)),
            ('full_understanding_known','පරිඤ්ඤාහි','ඥාතපරිඥා',(False,True)),
            ('full_understanding_abandonment','පහානපරිඤ්ඤාය','පරිඥායෙන්',(True,False)),
        ]:self.assertEqual(canonical_sides({'pali':p,'sinhala':s},k,CANONICAL_TERMS),want)
    def test_binding_and_scope(self):
        evidence={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.g['edges']}
        self.assertEqual({k for k in evidence if k[3]!='mentions' and (k[1] in IDS or k[2] in IDS) and not __import__('test_culaniddesa_batch').is_new_ref(k[0])},CLAIMS)
        rules={k:v for p in FINGERPRINT_RULES.values() for k,v in p.items()}
        for k in CLAIMS:
            e=evidence[k];row=self.rows[k[0]]
            self.assertEqual(fingerprint(row),rules[k][1])
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(e['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),evidence)
