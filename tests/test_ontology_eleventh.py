"""Eleventh ontology expansion: explicit bilingual receipts and exact prior graph."""
import json,hashlib,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,mention_sides
from reviewed_semantics import fingerprint
from reviewed_lexicon import canonical_sides
IDS={'right_effort', 'sensual_taint', 'ignorance_taint', 'bodily_misconduct', 'right_concentration', 'becoming_taint', 'volition', 'right_action', 'verbal_misconduct', 'right_livelihood', 'higher_wisdom_training', 'mental_misconduct'}
EXPECTED={'right_action': ['mnd3.7#s03'], 'right_livelihood': ['mnd3.7#s03'], 'right_effort': ['mnd3.7#s03'], 'right_concentration': ['mnd3.7#s03'], 'higher_wisdom_training': ['mnd2.4#s02', 'mnd2.4#s05'], 'volition': ['mnd2.4#s09', 'mnd2.5#s05'], 'sensual_taint': ['iti56#s02', 'iti57#s02', 'iti57#s04'], 'becoming_taint': ['iti56#s02', 'iti57#s02', 'iti57#s04'], 'ignorance_taint': ['iti56#s02', 'iti57#s02'], 'bodily_misconduct': ['dhp231', 'iti30#s04', 'iti31#s04', 'iti64#s02', 'iti64#s04', 'iti65#s04', 'iti70#s02', 'iti70#s04', 'iti83#s10', 'iti99#s05', 'mnd2.7#s09', 'mnd2.8#s06', 'mnd3.7#s03', 'mnd4.6#s02'], 'verbal_misconduct': ['dhp232', 'iti30#s04', 'iti31#s04', 'iti64#s02', 'iti64#s04', 'iti65#s04', 'iti70#s02', 'iti70#s04', 'iti83#s10', 'iti99#s05', 'snp3.1#s03', 'mnd1.5#s04', 'mnd2.7#s09', 'mnd2.8#s07', 'mnd3.7#s03', 'mnd4.6#s02'], 'mental_misconduct': ['dhp233', 'iti30#s04', 'iti31#s04', 'iti64#s02', 'iti64#s04', 'iti65#s04', 'iti70#s02', 'iti70#s04', 'iti83#s10', 'iti99#s05', 'mnd1.5#s04', 'mnd2.7#s09', 'mnd3.7#s03', 'mnd4.6#s02']}
HELD={'right_action': [], 'right_livelihood': [], 'right_effort': [], 'right_concentration': [], 'higher_wisdom_training': [], 'volition': [], 'sensual_taint': [], 'becoming_taint': ['snp3.4#s22'], 'ignorance_taint': [], 'bodily_misconduct': ['dhp281', 'iti70#s06', 'mnd1.5#s04', 'mnd2.7#s01'], 'verbal_misconduct': ['dhp1', 'dhp96', 'dhp281', 'iti70#s06', 'pv1.9#s04'], 'mental_misconduct': ['dhp96', 'dhp281', 'iti70#s06', 'mnd2.8#s08']}
CLAIMS={('mnd3.7#s03', 'panna', 'issa', 'quells'), ('mnd3.7#s03', 'panna', 'bodily_misconduct', 'quells'), ('jat228.10#s6725', 'dana', 'miserliness', 'contrasts_with'), ('mnd4.8#s02', 'magga', 'conceit', 'quells'), ('mnd2.4#s04', 'third_jhana', 'sati', 'described_as'), ('mnd4.8#s02', 'magga', 'sensual_lust', 'quells'), ('mnd1.3#s11', 'body_mindfulness', 'sati', 'conditions'), ('mnd3.7#s03', 'panna', 'mental_misconduct', 'quells'), ('mnd4.8#s02', 'magga', 'doubt', 'quells'), ('mnd4.8#s02', 'magga', 'form_lust', 'quells'), ('mnd3.7#s03', 'panna', 'pamada', 'quells'), ('mnd2.4#s04', 'higher_mind', 'fourth_jhana', 'described_as'), ('mnd3.7#s03', 'panna', 'verbal_misconduct', 'quells'), ('mnd4.8#s02', 'magga', 'formless_lust', 'quells'), ('mnd3.7#s05', 'dukkha', 'conceit', 'conditions'), ('mnd4.8#s02', 'magga', 'restlessness', 'quells'), ('mnd4.8#s02', 'magga', 'attachment_to_rites', 'quells'), ('mnd1.3#s11', 'mindfulness_of_breath', 'sati', 'conditions')}

def pre_eleventh_graph(g):
    from test_mahaniddesa_parama import pre_parama_graph
    g=pre_parama_graph(g)
    old=dict(g)
    old['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
    old['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS and (e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']) not in CLAIMS]
    return old

class EleventhOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
    def test_prior_preserved(self):
        g=pre_eleventh_graph(self.graph)
        self.assertEqual(len(g['edges']),28760)
        self.assertEqual(len(g['anchors']),15921)
        self.assertEqual(hashlib.sha256((json.dumps(g,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'c8289b291427d48b48bb13566c61cff34782e01d0f66dc4b99d58f0f6d9cb5ed')
    def test_exact_new_mentions_and_holds(self):
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertEqual(self.report['node_tiers'],{'canonical':281,'contextual_phrase':82})
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
        review=json.loads((ROOT/'graph/needs_review.json').read_text())
        for k,refs in EXPECTED.items():
            self.assertEqual({e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_graph(self.graph)['edges'] if e['relation_type']=='mentions' and e['target_id']==k and not __import__('test_culaniddesa_second_batch').is_new_ref(e['sutta_ref']) and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd5.','mnd6.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))},set(refs),k)
            for ref in refs:self.assertEqual(canonical_sides(self.rows[ref],k,CANONICAL_TERMS),(True,True))
            self.assertEqual({e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_held(review) if e['relation_type']=='mentions' and e['target_id']==k and not __import__('test_culaniddesa_second_batch').is_new_ref(e['sutta_ref']) and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd5.','mnd6.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))},set(HELD[k]),k)
        self.assertEqual(mention_sides('mnd',{'id':'fixture','pali':'සම්මාසමාධිනා','sinhala':'සමාධිය'},'right_concentration'),(True,False))
        self.assertEqual(mention_sides('iti',{'id':'fixture','pali':'කාමාසවො','sinhala':'භවාස්රවය'},'becoming_taint'),(False,True))
    def test_reviewed_directed_claims(self):
        es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges']}
        for k in CLAIMS:
            e=es[k];r=self.rows[k[0]]
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
            self.assertTrue(e['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),es)
