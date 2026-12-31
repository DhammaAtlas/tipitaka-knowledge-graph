"""Tenth ontology: exact prior graph reconstruction and explicit bilingual coverage."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS,mention_sides
from reviewed_lexicon import canonical_sides
IDS={'first_jhana','second_jhana','third_jhana','fourth_jhana','infinite_space','infinite_consciousness','nothingness_base','neither_perception_nor_nonperception','form_lust','formless_lust','right_mindfulness','five_clinging_aggregates'}
EXPECTED={
'first_jhana':['thig106.13#s33','mnd1.3#s05','mnd2.1#s14','mnd2.4#s04'],
'second_jhana':['mnd1.3#s05','mnd2.1#s14','mnd2.4#s04','mnd2.8#s07'],
'third_jhana':['mnd1.3#s05','mnd2.1#s14','mnd2.4#s04'],
'fourth_jhana':['mnd1.3#s05','mnd2.1#s14','mnd2.4#s04','mnd2.8#s06'],
'infinite_space':['ud8.1#s03','mnd1.3#s05','mnd2.1#s14'],
'infinite_consciousness':['ud8.1#s03','mnd1.3#s05','mnd2.1#s14'],
'nothingness_base':['ud8.1#s03','mnd1.3#s05','mnd2.1#s14'],
'neither_perception_nor_nonperception':['ud8.1#s03','mnd1.3#s05','mnd1.6#s03','mnd2.1#s14'],
'form_lust':['mnd2.1#s14'],'formless_lust':['mnd2.1#s14'],
'right_mindfulness':['mnd1.3#s11'],'five_clinging_aggregates':['khp4#s05']}
CLAIMS={('mnd2.4#s04',s,t,'described_as') for s,t in [('first_jhana','piti'),('second_jhana','piti'),('third_jhana','upekkha'),('fourth_jhana','sati')]}
def pre_tenth_graph(g):
    from test_mahaniddesa_duttha import pre_duttha_graph
    g=pre_duttha_graph(g)
    old=dict(g)
    old['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
    old['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS]
    return old

class TenthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
    def test_prior_byte_exact(self):
        old=pre_tenth_graph(self.graph)
        self.assertEqual(len(old['edges']),28362)
        self.assertEqual(len(old['anchors']),15817)
        self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'a5cf8d777e69223a04b2ef3979df76699b42f19b188d41eb63c7d1a0a8a1dfd6')
    def test_reviewed_pairs(self):
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertEqual(self.report['node_tiers'],{'canonical':281,'contextual_phrase':82})
        for k,refs in EXPECTED.items():
            self.assertEqual({e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_graph(self.graph)['edges'] if e['relation_type']=='mentions' and e['target_id']==k and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd3.','mnd4.','mnd5.','mnd6.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))},set(refs),k)
            for ref in refs:self.assertEqual(canonical_sides(self.rows[ref],k,CANONICAL_TERMS),(True,True))
        for key,pa,si in [('form_lust','අරූපරාගා','අරූපරාගයෙන්'),('first_jhana','දුතියජ්ඣානං','දෙවැනි දැහැනට'),('right_mindfulness','සති','ස්මෘතියෙක්')]:
            self.assertEqual(mention_sides('mnd',{'id':'fixture','pali':pa,'sinhala':si},key),(False,False))
        self.assertNotIn('ud3.3#s14',EXPECTED['fourth_jhana'])
        self.assertFalse(any(x.startswith('snp5.7') for x in EXPECTED['nothingness_base']))
    def test_scoped_claims(self):
        edges={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges']}
        for k in CLAIMS:
            e=edges[k];r=self.rows[k[0]]
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
            self.assertTrue(e['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),edges)
