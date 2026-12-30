"""Thirteenth exact ontology expansion: retain all previous receipts and edges."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint

IDS=set('wrong_intention wrong_speech wrong_action wrong_livelihood wrong_effort wrong_mindfulness wrong_concentration right_knowledge wrong_knowledge right_liberation wrong_liberation'.split())
PAIRS=dict(zip('right_intention right_speech right_action right_livelihood right_effort right_mindfulness right_concentration right_knowledge right_liberation'.split(),'wrong_intention wrong_speech wrong_action wrong_livelihood wrong_effort wrong_mindfulness wrong_concentration wrong_knowledge wrong_liberation'.split()))
CLAIMS={('mnd3.7#s03',a,b,'quells') for a,b in PAIRS.items()}|{('mnd8.11#s04',a,PAIRS[a],'quells') for a in ('right_intention','right_liberation')}

def pre_thirteenth_graph(g):
    from test_mahaniddesa_magandiya import pre_magandiya_graph
    g=pre_magandiya_graph(g)
    prior=dict(g)
    prior['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
    prior['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS]
    return prior

class ThirteenthOntologyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
    def test_prior_graph_exact_and_receipts_unchanged(self):
        prior=pre_thirteenth_graph(self.graph)
        self.assertEqual(len(prior['edges']),29619)
        self.assertEqual(len(prior['anchors']),16159)
        self.assertEqual(hashlib.sha256((json.dumps(prior,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'a0b718cbaf97745ccce85668a2a21439a63a799f6a3b6b7e6fe0b2bb63b4a3b9')
    def test_new_canonical_headwords_exact_pair_and_negative(self):
        self.assertEqual(len(CANONICAL_TERMS),263)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==263 for c in self.report['collections'].values()))
        for k in IDS:
            refs={e['sutta_ref'] for e in self.graph['edges'] if e['relation_type']=='mentions' and e['target_id']==k}
            self.assertIn('mnd3.7#s03',refs,k)
            for ref in refs:self.assertEqual(canonical_sides(self.rows[ref],k,CANONICAL_TERMS),(True,True))
        self.assertEqual(canonical_sides({'pali':'සම්මාසති','sinhala':'මිත්ථ්යාස්මෘතිය'},'wrong_mindfulness',CANONICAL_TERMS),(False,True))
        self.assertEqual(canonical_sides({'pali':'මිච්ඡාසති','sinhala':'සම්යග්ස්මෘතිය'},'wrong_mindfulness',CANONICAL_TERMS),(True,False))
    def test_exact_direction_and_scoped_fingerprints(self):
        es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges']}
        actual={k for k in es if k[3]!='mentions' and (k[1] in IDS or k[2] in IDS) and not k[0].startswith(('mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
        self.assertEqual(actual,CLAIMS)
        rules={k:v for book in FINGERPRINT_RULES.values() for k,v in book.items()}
        for key in CLAIMS:
            e=es[key];r=self.rows[key[0]]
            self.assertEqual(fingerprint(r),rules[key][1])
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(e['editorial_conditions'])
            self.assertNotIn((key[0],key[2],key[1],key[3]),es)
