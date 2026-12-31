"""Recollection and miserliness: exact prior release projection and bilateral evidence."""
import unittest,json,sys,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint
MISER=set('dwelling_miserliness family_miserliness gain_miserliness praise_miserliness teaching_miserliness'.split())
RECOL=set('recollection_buddha recollection_dhamma recollection_sangha recollection_virtue recollection_generosity recollection_deities mindfulness_death'.split())
IDS=MISER|RECOL
CLAIMS={('mnd2.3#s05','miserliness',k,'described_as') for k in MISER}|{('mnd1.3#s11',k,'sati','conditions') for k in RECOL}
def pre_seventeenth_graph(g):
    from test_culaniddesa_opening import prior_graph
    g=prior_graph(g)
    old=dict(g)
    old['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
    old['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS]
    return old
def prior_held(held):
    from test_culaniddesa_opening import prior_held as pre_nc_held
    return [e for e in pre_nc_held(held) if e['source_id'] not in IDS and e['target_id'] not in IDS]
def digest(x):
    return hashlib.sha256((json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest()
class SeventeenthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.g=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.held=json.loads((ROOT/'graph/needs_review.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
    def test_exact_v166_projection(self):
        self.assertEqual(digest(pre_seventeenth_graph(self.g)),'35296335e181d09ce1bdfc99755da9053109f2faf185b690a42e76b948b56a04')
        self.assertEqual(digest(prior_held(self.held)),'097b739cd014dbbb0446ee449471ad39edd7379b8c04323b6432fda912ad29e0')
        self.assertEqual(len(self.g['anchors']),17355+77+23+55+123+59+151+130+112)
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertEqual(len(self.report['collections']),107+1+1+1+1+1+4+4+3)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
    def test_bilingual_mentions_and_held_shortened_lists(self):
        for k in IDS:
            edges=[e for e in self.g['edges'] if e['relation_type']=='mentions' and e['target_id']==k]
            self.assertTrue(edges,k)
            for e in edges:
                row=self.rows[e['sutta_ref']]
                self.assertEqual(canonical_sides(row,k,CANONICAL_TERMS),(True,True))
                self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
        for k,p,s,want in [
          ('dwelling_miserliness','මච්ඡරියං','ආවාසමාත්සර්ය්යය',(False,True)),
          ('family_miserliness','කුලමච්ඡරියං','මාත්සර්ය්ය',(True,False)),
          ('recollection_buddha','බුද්ධො','බුද්ධානුස්මෘතිය',(False,True)),
          ('mindfulness_death','මරණසතිං','මරණය',(True,False)),
          ('recollection_generosity','චාගානුස්සතියා','ත්යාගානුස්මෘතියෙන්',(True,True)),
        ]:self.assertEqual(canonical_sides({'pali':p,'sinhala':s},k,CANONICAL_TERMS),want)
        for k in MISER:
            self.assertTrue(any(e['target_id']==k and e['sutta_ref']=='mnd6.6#s02' for e in self.held))
        self.assertTrue(any(e['target_id']=='recollection_generosity' and e['sutta_ref']=='mnd1.3#s05' for e in self.held))
    def test_scoped_claims(self):
        e={(x['sutta_ref'],x['source_id'],x['target_id'],x['relation_type']):x for x in self.g['edges']}
        self.assertEqual({k for k in e if k[3]!='mentions' and (k[1] in IDS or k[2] in IDS) and not __import__('test_culaniddesa_batch').is_new_ref(k[0])},CLAIMS)
        rules={k:v for p in FINGERPRINT_RULES.values() for k,v in p.items()}
        for k in CLAIMS:
            row=self.rows[k[0]];claim=e[k]
            self.assertEqual(rules[k][1],fingerprint(row))
            self.assertEqual((claim['evidence_quote_pali'],claim['evidence_quote_sinhala']),(row['pali'],row['sinhala']))
            self.assertEqual(claim['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(claim['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),e)
