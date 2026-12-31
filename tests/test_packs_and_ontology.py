"""Pack ingestion and the common quote-preserving acceptance/telemetry contract."""
import json
from pathlib import Path
import sys
import unittest
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from packs import PACKS, ENTITY_TYPES
from ingest_bjt import receipt_index
from verify_graph import verify, trusted_index, EDGE_KEYS

class PacksAndOntologyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index=trusted_index()
        cls.nodes=cls.load('nodes.json')
        cls.report=cls.load('verification_report.json')
        cls.graph=cls.load('verified_graph.json')
        cls.queue=cls.load('needs_review.json')

    @staticmethod
    def load(name):
        return json.loads((ROOT/'graph'/name).read_text(encoding='utf-8'))

    def test_manifest_dispatch_and_record_map(self):
        self.assertEqual([p.id for p in PACKS],['dhp','ud','iti','snp','snp-2','snp-3','snp-4','snp-5','khp','thag','thag-2','thag-3','thag-4','thag-5','thag-6','thag-7','thag-8','thag-9','thag-10','thag-11','thag-12','thag-13','thag-14','thag-16','thag-20','thag-30','thag-40','thag-50','thag-60','thag-70','thig','thig-3-4','thig-5','thig-6','thig-7','thig-8-11','vv','vv-2','vv-3','vv-4','vv-5','vv-6','vv-7','pv','pv-2','pv-3','pv-4','bv','bv-1-3','bv-4-6','bv-7-9','bv-10-12','bv-13-15','bv-16-18','bv-19-21','bv-22-24','bv-closing','cp','jat','jat-2','jat-3','jat-4','jat-5','jat-6','jat-7','jat-8','jat-9','jat-10','jat-11','jat-12','jat-13','jat-14','jat-15','jat-16','jat-17','jat-18','jat-19','jat-20','jat-21','jat-21-closing','jat-22','jat-22-2','jat-22-3','jat-22-4','jat-22-5','jat-22-6','jat-22-7','jat-22-8','jat-22-9','jat-22-10','mnd','mnd-2','mnd-3','mnd-4','mnd-5','mnd-6','mnd-7','mnd-8','mnd-9','mnd-10','mnd-11','mnd-12','mnd-13','mnd-14','mnd-15','mnd-16','nc','nc-1','nc-2','nc-3','nc-4','nc-5','nc-6','nc-7','nc-8','nc-9','nc-10','nc-11','nc-12','nc-13','nc-14','nc-15','nc-16'])
        self.assertEqual([len(p.rows(self.index)) for p in PACKS],[423,618,815,262,205,459,210,171,96,240,146,64,59,72,98,40,27,10,77,12,24,14,30,34,254,110,40,56,70,73,66,37,72,55,24,337,154,115,144,168,190,66,173,94,282,130,298,267,116,128,127,134,114,112,123,131,55,350,150,206,150,200,140,140,159,95,113,177,118,132,151,285,384,368,245,182,133,184,289,227,122,151,125,165,170,199,191,321,310,781,69,114,45,59,40,80,58,60,77,105,91,82,119,187,154,211,170,77,23,55,123,59,47,58,24,22,27,30,23,50,32,53,27])
        self.assertEqual(set(receipt_index(self.index)),set(self.graph['anchors']))

    def test_candidate_telemetry_closes_for_every_pack(self):
        self.assertGreaterEqual(sum(self.report['collections'][k]['verified_edges'] for k in ('dhp','ud','iti')),3245)
        self.assertGreaterEqual(self.report['semantic_summary']['edges_with_receipts'],151)
        self.assertEqual(self.report['total_exact_receipts'],17355+77+23+55+123+59+151+130+112)
        self.assertEqual(sum(p['candidate_edges'] for p in self.report['collections'].values()),self.report['total_edges_extracted'])
        for pack in PACKS:
            book=self.report['collections'][pack.id]
            tm=book['mention_telemetry']
            self.assertGreater(tm['common_quarantined'],0)
            self.assertEqual(tm['canonical_targets_scanned'],281)
            self.assertEqual(tm['canonical_record_target_pairs'],281*tm['eligible_records'])
            self.assertGreaterEqual(tm['enabled_lexical_targets'],281)
            self.assertEqual(tm['eligible_record_target_pairs'],tm['eligible_records']*tm['enabled_lexical_targets'])
            self.assertEqual(tm['common_candidates'],tm['common_verified']+tm['common_quarantined'])
            self.assertEqual(tm['common_verified'],book['lexical_mentions'])
            self.assertEqual(tm['common_quarantined']+tm['by_stage']['legacy_only']['quarantined']
                             +int(pack.id=='dhp'),book['needs_review_edges'])
            self.assertEqual(sum(book['review_reasons'].values()),book['needs_review_edges'])
            # Earlier packs happened to list a bilingual mismatch first; a reviewed
            # proper-name overlap is first in chapter nine. Test both the first
            # held mention and the required bilingual mismatch explicitly.
            held=[e for e in self.queue if e['relation_type']=='mentions' and
                  self.graph['record_metadata'][e['sutta_ref']]['collection']==pack.id]
            item=next(e for e in held if e['review_reason']=='bilingual_mention_not_matched')
            self.assertEqual(item['review_reason'],'bilingual_mention_not_matched')
            examples=[dict(item,status='verified')]
            if held[0] is not item:examples.append(dict(held[0],status='verified'))
            self.assertEqual(verify(self.index,self.nodes,examples)[0],[])

    def test_shared_diagnostic_probe_uses_one_inventory(self):
        probe=self.report['matched_target_probe']
        self.assertEqual(probe['matcher'],'identical_portable_canonical_sides')
        self.assertEqual(len(probe['target_ids']),281)
        self.assertEqual(set(probe['target_ids']),{n['id'] for n in self.nodes if n.get('node_tier')=='canonical'})
        for pack in PACKS:
            book=probe['books'][pack.id]
            self.assertEqual(book['eligible_record_target_pairs'],len(pack.rows(self.index))*len(probe['target_ids']))
            self.assertEqual(book['eligible_record_target_pairs'],
                sum(book[stage] for stage in ('bilingual','pali_only','sinhala_only','neither')))

    def test_curated_promotions_preserve_existing_labels(self):
        from extract_graph import LABELS
        expected={'becoming':'භව','contact':'ඵස්ස','feeling':'වෙදනා','ignorance':'අවිජ්ජා','lust':'රාග','consciousness':'විඤ්ඤාණ','name_form':'නාමරූප','sense_bases':'සළායතන','clinging':'උපාදාන','energy':'විරිය','ill_will':'බ්‍යාපාද','doubt':'කඞ්ඛා','patience':'ඛන්ති','i_am_conceit':'අස්මිමාන','mindfulness_of_breath':'ආනාපානසති','non_returning':'අනාගාමිත්තා','unconditioned':'අසඞ්ඛත','miserliness':'මච්ඡරිය'}
        actual={n['id']:n['name_pali'] for n in self.nodes if n.get('node_tier')=='canonical' and n['id'] not in LABELS}
        self.assertEqual(actual,expected)
        hubs=self.report['research_context']['cross_text_hubs']
        for item,pali in expected.items():
            if item in hubs:
                self.assertEqual((hubs[item]['node_tier'],hubs[item]['name_pali']),('canonical',pali))
            elif item=='sense_bases':
                self.assertEqual({self.graph['record_metadata'][e['sutta_ref']]['collection'] for e in self.graph['edges'] if e['target_id']==item or e['source_id']==item},{'ud'})
            else:
                self.fail(f'Expected cross-text attestation for {item}')


    def test_ontology_layers_and_metadata_integrity(self):
        counts=Counter(n['node_tier'] for n in self.nodes if n['type'] in ENTITY_TYPES)
        self.assertEqual(counts,{'canonical':281,'contextual_phrase':82})
        self.assertTrue(all('node_tier' not in n for n in self.nodes if n['type'] not in ENTITY_TYPES))
        self.assertTrue(all(x['node_tier'] in counts for x in self.report['research_context']['cross_text_hubs'].values()))
        semantic=[e for e in self.graph['edges'] if e['relation_type'] not in {'mentions','part_of'}]
        self.assertTrue(all(e['editorial_scope'] for e in semantic))
        condition=next(e for e in semantic if 'editorial_conditions' in e)
        result,_,_=verify(self.index,self.nodes,[dict(condition,editorial_conditions=['fabricated'],editorial_scope='fabricated')])
        self.assertEqual(result,[condition])
        self.assertEqual(set(condition)&EDGE_KEYS,EDGE_KEYS)
        self.assertEqual(self.report['semantic_edges_with_editorial_conditions'],sum('editorial_conditions' in e for e in semantic))

    def test_buddhavamsa_name_overlaps_remain_quarantined(self):
        from verify_graph import BV_NAME_OVERLAP
        held=[e for e in self.queue if e['review_reason']=='reviewed_name_or_title_overlap']
        self.assertEqual({(e['sutta_ref'],e['target_id']) for e in held},BV_NAME_OVERLAP)
        for e in held:
            self.assertEqual(verify(self.index,self.nodes,[dict(e,status='verified')])[0],[])
