"""Twelfth ontology expansion: exact historical projection and bilingual gates."""
import hashlib,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import receipt_index
from extract_graph import CANONICAL_TERMS, FINGERPRINT_RULES
from reviewed_lexicon import canonical_sides
from reviewed_semantics import fingerprint

IDS=set(['bodily_good_conduct', 'verbal_good_conduct', 'mental_good_conduct', 'investigation_of_dhamma', 'covetousness', 'good_person', 'bad_person', 'non_covetousness', 'non_delusion', 'taintless', 'mental_defilements', 'recollection_of_peace'])
EXPECTED_COUNTS={"bad_person":(6,41),"bodily_good_conduct":(6,2),"covetousness":(18,9),"good_person":(34,105),"investigation_of_dhamma":(6,1),"mental_defilements":(1,2),"mental_good_conduct":(7,0),"non_covetousness":(1,0),"non_delusion":(4,2),"recollection_of_peace":(2,0),"taintless":(31,36),"verbal_good_conduct":(6,2)}
CLAIMS=set(map(tuple,[['mnd2.8#s06', 'bodily_good_conduct', 'bodily_misconduct', 'contrasts_with'], ['mnd2.8#s07', 'verbal_good_conduct', 'verbal_misconduct', 'contrasts_with'], ['mnd2.8#s08', 'mental_good_conduct', 'mental_misconduct', 'contrasts_with'], ['mnd2.7#s09', 'non_covetousness', 'covetousness', 'contrasts_with'], ['mnd3.4#s06', 'good_person', 'bad_person', 'contrasts_with'], ['mnd6.6#s04', 'panna', 'investigation_of_dhamma', 'described_as'], ['mnd6.6#s04', 'panna', 'non_delusion', 'described_as'], ['mnd1.3#s11', 'recollection_of_peace', 'sati', 'conditions'], ['mnd4.5#s04', 'investigation_of_dhamma', 'nibbana', 'leads_to'], ['jat228.10#s6723', 'good_person', 'dana', 'described_as']]))

def pre_twelfth_graph(g):
    from test_ontology_thirteenth import pre_thirteenth_graph
    g=pre_thirteenth_graph(g)
    old=dict(g)
    old['anchors']={k:v for k,v in g['anchors'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
    old['record_metadata']={k:v for k,v in g['record_metadata'].items() if not k.startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
    old['collections']={k:v for k,v in g['collections'].items() if k not in ('mnd-7','mnd-8')}
    old['nodes']=[n for n in g['nodes'] if n['id'] not in IDS and not n['id'].startswith(('mnd7','mnd8'))]
    old['edges']=[e for e in g['edges'] if e['source_id'] not in IDS and e['target_id'] not in IDS and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))]
    return old

class TwelfthOntologyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        cls.report=json.loads((ROOT/'graph/verification_report.json').read_text())
        cls.rows=receipt_index(json.loads((ROOT/'data/processed/verses.json').read_text()))
    def test_prior_exact(self):
        old=pre_twelfth_graph(self.graph)
        self.assertEqual(len(old['edges']),29154)
        self.assertEqual(len(old['anchors']),16041)
        self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'22c1e9ab534f1bd6ab19a1d3a929adba24d609332279c025ae8b0877d09c6901')
    def test_all_targets_and_attestations(self):
        self.assertEqual(len(CANONICAL_TERMS),281)
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in self.report['collections'].values()))
        review=json.loads((ROOT/'graph/needs_review.json').read_text())
        for key in IDS:
            refs={e['sutta_ref'] for e in __import__('test_culaniddesa_third_batch').prior_graph(self.graph)['edges'] if e['relation_type']=='mentions' and e['target_id']==key and not __import__('test_culaniddesa_second_batch').is_new_ref(e['sutta_ref']) and not e['sutta_ref'].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
            held={e["sutta_ref"] for e in __import__('test_culaniddesa_third_batch').prior_held(review) if e["relation_type"]=="mentions" and e["target_id"]==key and not __import__('test_culaniddesa_second_batch').is_new_ref(e["sutta_ref"]) and not e["sutta_ref"].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))}
            nc_refs={r for r in refs if r.startswith("nc1.")}
            nc_held={r for r in held if r.startswith("nc1.")}
            self.assertEqual((len(refs-nc_refs),len(held-nc_held)),EXPECTED_COUNTS[key],key)
            self.assertEqual((len(nc_refs),len(nc_held)),(4,1) if key=="taintless" else (0,0),key)
            for ref in refs:self.assertEqual(canonical_sides(self.rows[ref],key,CANONICAL_TERMS),(True,True))
        self.assertEqual(canonical_sides({'pali':'අසප්පුරිසා','sinhala':'අසත්පුරුෂයෝ'},'good_person',CANONICAL_TERMS),(False,False))
        self.assertEqual(canonical_sides({'pali':'මනොදුච්චරිතං','sinhala':'මනස්සුචරිතය'},'mental_good_conduct',CANONICAL_TERMS),(False,True))
        self.assertEqual(canonical_sides({'pali':'උපසම්පජ්ජ','sinhala':'උපශමානුස්මෘතිය'},'recollection_of_peace',CANONICAL_TERMS),(False,True))
    def test_exact_new_claims(self):
        es={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in self.graph['edges']}
        self.assertEqual({k for k,e in es.items() if (k[1] in IDS or k[2] in IDS) and k[3]!='mentions' and not __import__('test_culaniddesa_second_batch').is_new_ref(k[0]) and not k[0].startswith(('nc7.','nc8.','nc9.','nc10.','nc6.','nc5.','nc4.','nc3.','nc2.','mnd7.','mnd8.','mnd9.','mnd10.','mnd11.','mnd12.','mnd13.','mnd14.','mnd15.','mnd16.'))},CLAIMS)
        rules={k:v for book in FINGERPRINT_RULES.values() for k,v in book.items()}
        for k in CLAIMS:
            e=es[k];r=self.rows[k[0]]
            self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertEqual(fingerprint(r),rules[k][1])
            self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(r['pali'],r['sinhala']))
            self.assertTrue(e['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),es)
