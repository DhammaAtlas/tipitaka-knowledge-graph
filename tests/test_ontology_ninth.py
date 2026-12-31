"""Ninth ontology expansion: exact paired attestation, preserved previous graph and directed claims."""
import json,hashlib,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS, mention_sides
from reviewed_lexicon import canonical_sides
from ontology_headwords import SENSE_OVERLAP
IDS = {'full_understanding', 'liberation_knowledge', 'purification', 'direct_knowledge', 'rebirth', 'liberation_wisdom', 'awakening', 'nonclinging', 'liberation_mind', 'noble_disciple', 'restraint', 'true_teaching'}
EXPECTED = {'direct_knowledge': ['iti85#s05', 'bv2#s29', 'bv2#s33', 'bv10.11#s29', 'bv10.12#s08', 'bv10.12#s31', 'bv16.16#s08', 'bv16.18#s25'], 'full_understanding': ['iti36#s02', 'iti36#s04', 'iti51#s04', 'iti63#s05', 'iti73#s05', 'snp3.4#s04', 'snp3.4#s23', 'snp3.6#s38', 'snp3.12#s23', 'snp3.12#s39', 'snp3.12#s49', 'snp5.8#s07', 'snp5.8#s08', 'thag1.90#s01', 'thag1.120#s01', 'thag2.21#s01', 'thag2.21#s02', 'thag5.11#s05', 'thag6.11#s06', 'thag9.1#s01', 'thig103.8#s05', 'thig104.2#s06', 'thig104.7#s06', 'jat10.3#s1380'], 'liberation_mind': ['ud4.1#s07', 'ud4.1#s08', 'ud4.1#s09', 'ud4.1#s10', 'ud4.1#s11', 'ud4.1#s12', 'snp3.12#s06', 'snp3.12#s08'], 'liberation_wisdom': ['snp3.12#s06', 'snp3.12#s08'], 'true_teaching': ['dhp60', 'dhp194', 'dhp364', 'iti83#s08', 'iti83#s09', 'iti86#s04', 'iti104#s02', 'iti104#s09', 'iti107#s04', 'thag4.3#s04', 'thag5.11#s04', 'thag6.3#s02', 'thag6.3#s05', 'thag20.10#s11', 'thag20.10#s14', 'thag30.3#s21', 'thag30.3#s38', 'thag40.1#s27', 'thag60.1#s35', 'bv3.1#s30', 'bv4.4#s03', 'bv22.24#s48', 'jat1.3#s03', 'jat20.2#s3794', 'jat210.5#s4237', 'jat210.5#s4271', 'jat222.4#s4888'], 'purification': ['dhp274', 'snp4.8#s01', 'snp4.12#s15', 'thag16.1#s06', 'thag70.1#s27', 'jat3.49#s503', 'jat3.49#s504'], 'liberation_knowledge': ['ud4.1#s09', 'ud4.1#s13', 'iti104#s02', 'iti104#s05'], 'nonclinging': ['ud3.10#s11', 'snp3.6#s48', 'snp3.7#s48', 'snp3.12#s43', 'snp3.12#s46', 'thag20.1#s07', 'thag20.6#s23', 'thag20.7#s02', 'thag20.7#s03', 'thag20.7#s20', 'thag40.1#s09', 'thag40.1#s10', 'thag40.1#s11', 'bv4.5#s39'], 'rebirth': ['ud3.10#s11', 'ud4.9#s04', 'iti8#s04', 'iti94#s04', 'iti104#s10', 'snp1.9#s10', 'snp1.9#s11', 'snp3.5#s20', 'snp3.12#s13', 'snp3.12#s17', 'snp3.12#s32', 'snp3.12#s36', 'snp3.12#s48', 'thag1.67#s01', 'thag1.80#s01', 'thag1.87#s01', 'thag1.90#s01', 'thag2.25#s02', 'thag2.41#s02', 'thag2.48#s02', 'thag3.12#s03', 'thag4.8#s01', 'thag5.4#s04', 'thag5.5#s05', 'thag5.6#s05', 'thag6.11#s06', 'thag6.14#s04', 'thag7.5#s07', 'thag10.2#s10', 'thag10.5#s09', 'thag20.9#s17', 'thag30.3#s39', 'thag40.1#s28', 'thag40.1#s37', 'thag50.1#s22', 'thig101.20#s02', 'thig102.3#s03', 'thig103.8#s05', 'thig104.6#s04', 'thig104.7#s06', 'bv2#s06', 'jat13.7#s1865'], 'noble_disciple': ['iti82#s03', 'iti82#s04', 'iti82#s05', 'snp1.5#s08'], 'restraint': ['dhp185', 'dhp360', 'dhp361', 'dhp375', 'ud4.6#s04', 'iti35#s02', 'iti35#s04', 'snp5.2#s03', 'snp5.2#s04', 'thag12.1#s06', 'jat16.8#s3007', 'jat210.4#s4178'], 'awakening': ['ud4.1#s09', 'ud5.3#s09', 'iti79#s05', 'iti79#s06', 'iti80#s05', 'iti110#s12', 'snp3.4#s28', 'snp3.11#s15', 'snp3.11#s18', 'snp3.12#s02', 'snp4.16#s09', 'bv1#s70', 'bv2#s134', 'bv2#s139', 'bv2#s142', 'bv2#s144', 'bv2#s147', 'bv2#s149', 'bv2#s152', 'bv2#s154', 'bv2#s159', 'bv2#s162', 'bv2#s164', 'bv4.4#s03', 'bv7.9#s06', 'bv13.14#s01', 'bv16.16#s02', 'bv19.19#s02', 'bv19.19#s17', 'bv19.20#s02', 'bv19.21#s02', 'bv22.22#s02', 'bv22.23#s02', 'bv22.24#s02', 'bv25.25#s01', 'bv25.25#s20']}
CLAIMS = [('ud4.1#s08', 'sila', 'liberation_mind', 'conditions'), ('ud4.1#s10', 'energy', 'liberation_mind', 'conditions'), ('ud4.1#s11', 'panna', 'liberation_mind', 'conditions'), ('ud3.10#s11', 'nonclinging', 'rebirth', 'quells'), ('dhp274', 'magga', 'purification', 'leads_to'), ('snp5.2#s04', 'sati', 'restraint', 'described_as')]
def historical_graph(g):
    from test_ontology_tenth import pre_tenth_graph
    g=pre_tenth_graph(g)
    # Keep the exact prior release cohort while independently testing new book scope.
    later={k for k,v in g['record_metadata'].items() if v['collection'] in ('mnd','mnd-2','mnd-3','mnd-4')}
    g['nodes']=[n for n in g['nodes'] if not n['id'].startswith(('mnd1','mnd2','mnd3','mnd4'))]
    g['edges']=[e for e in g['edges'] if e['sutta_ref'] not in later]
    g['anchors']={k:v for k,v in g['anchors'].items() if k not in later}
    g['record_metadata']={k:v for k,v in g['record_metadata'].items() if k not in later}
    g['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd','mnd-2','mnd-3','mnd-4')}
    g['nodes']=[n for n in g['nodes'] if n['id'] not in IDS]
    g['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS]
    return g
class NinthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
    def test_preserve_prior_graph(self):
        g=historical_graph(self.graph)
        self.assertEqual(len(g['edges']),27598)
        self.assertEqual(len(g['anchors']),15634)
        self.assertEqual(hashlib.sha256((json.dumps(g,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'34fc7e325e03f61730e2133ac5d42204270111f18d3a3f0f5ab65f29b52f84be')
    def test_new_lexical_pairs(self):
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertEqual(self.report['node_tiers'],{'canonical':281,'contextual_phrase':82})
        for k,expected in EXPECTED.items():
            actual={e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_graph(self.graph)['edges'] if e['relation_type']=='mentions' and e['target_id']==k and not __import__('test_culaniddesa_second_batch').is_new_ref(e['sutta_ref']) and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','mnd1.','mnd2.','mnd3.','mnd4.','mnd5.','mnd6.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
            nc={"full_understanding":{"nc1.8#s06","nc1.8#s07"},"restraint":{"nc1.2#s03","nc1.2#s04"}}.get(k,set())
            self.assertEqual(actual,set(expected)|nc|set(json.loads((ROOT/'tests/fixtures/nc_ajita_mention_refs.json').read_text())['verified'].get(k,[])),k)
            for ref in actual:self.assertEqual(canonical_sides(self.rows[ref],k,CANONICAL_TERMS),(True,True))
        self.assertEqual(mention_sides('dhp',{'id':'fixture','pali':'අනුපාදානො','sinhala':'උපාදාන'},'nonclinging'),(True,False))
        self.assertEqual(mention_sides('dhp',{'id':'fixture','pali':'උපසම්පදා','sinhala':'විශුද්ධිය'},'purification'),(False,True))
        self.assertEqual(mention_sides('dhp',{'id':'fixture','pali':'භවො','sinhala':'පුනර්භවය'},'rebirth'),(False,True))
        for ref,k in [('jat11.8#s1628','restraint'),('jat11.8#s1635','restraint'),('cp3.12#s349','true_teaching')]:
            self.assertIn((ref,k),SENSE_OVERLAP)
            self.assertNotIn(ref,EXPECTED[k])
    def test_direction_and_fingerprint(self):
        e={(x['sutta_ref'],x['source_id'],x['target_id'],x['relation_type']):x for x in self.graph['edges']}
        for key in CLAIMS:
            x=e[key];r=self.rows[key[0]]
            self.assertEqual(x['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertEqual((x['evidence_quote_pali'],x['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
            self.assertTrue(x['editorial_conditions'])
            self.assertNotIn((key[0],key[2],key[1],key[3]),e)
