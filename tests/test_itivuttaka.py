import json
import sys
import unittest
from collections import defaultdict
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import receipt_index, record_metadata
from itivuttaka_graph import iti_mention, ITI_MENTIONS
from extract_graph import GRAPH, extract_nodes
from verify_graph import trusted_index, verify

class ItivuttakaPipelineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index=trusted_index()
        cls.iti=cls.index['itivuttaka']
        cls.receipts=receipt_index(cls.index)
        cls.meta=record_metadata(cls.index)
        cls.graph=json.loads((GRAPH/'verified_graph.json').read_text(encoding='utf8'))
        cls.report=json.loads((GRAPH/'verification_report.json').read_text(encoding='utf8'))
        cls.nodes=extract_nodes(cls.index) # Negative receipt checks need only the expected node inventory.

    def test_book_and_source_rows(self):
        self.assertEqual((len(self.iti['nipatas']),len(self.iti['chapters']),len(self.iti['suttas']),len(self.iti['segments'])),(4,11,112,815))
        self.assertEqual(self.iti['native_heading_fallbacks'],['iti1','iti2','iti3','iti4','iti6','iti9','iti30','iti35','iti36'])
        self.assertEqual((self.iti['cst_crosswalk_first_pair'],self.iti['cst_crosswalk_second_pair']),(75,28))
        self.assertEqual((len(self.iti['pali_only_excluded']),len(self.iti['summary_rows_excluded']),len(self.iti['book_synopsis_excluded'])),(7,11,1))
        self.assertEqual(self.iti['suttas'][10]['native_marker'],[1,2,1])
        self.assertEqual(self.iti['suttas'][-1]['native_marker'],[4,1,13])
        self.assertEqual(self.meta['iti1#s04']['bjt_anchor'],'kn-iti/0-9')
        self.assertNotIn('kn-iti/12-14',self.graph['anchors'].values())

    def test_receipt_index_and_three_way_bridge(self):
        g=self.graph
        self.assertEqual(g['record_metadata'],self.meta)
        self.assertEqual(sum(m['collection'] in {'dhp','ud','iti'} for m in g['record_metadata'].values()),1856)
        self.assertTrue({'dhp','ud','iti'} <= set(g['collections']))
        self.assertNotIn('iti1',g['anchors'])
        self.assertGreaterEqual(self.report['collections']['dhp']['verified_edges'],957)
        self.assertGreaterEqual(self.report['collections']['ud']['verified_edges'],886)
        self.assertGreaterEqual(self.report['collections']['iti']['verified_edges'],1402)
        counts=defaultdict(set)
        concept_ids={n['id'] for n in g['nodes'] if n['type'] in {'Concept','Person','Place','Event'}}
        for e in g['edges']:
            r=self.receipts[e['sutta_ref']]
            self.assertEqual((r['pali'],r['sinhala']),(e['evidence_quote_pali'],e['evidence_quote_sinhala']))
            for k in ('source_id','target_id'):
                if e[k] in concept_ids:
                    counts[e[k]].add(self.meta[e['sutta_ref']]['collection'])
        self.assertEqual(counts['citta'] & {'dhp','ud','iti'},{'dhp','ud','iti'})
        for key in ('dukkha','nibbana','tanha','metta'):
            self.assertEqual(counts[key] & {'dhp','ud','iti'},{'dhp','ud','iti'})
        computed={k for k,v in counts.items() if {'dhp','ud','iti'} <= v}
        original={'appamada','citta','dukkha','jara','kamma','marana','metta','nibbana','panna','sati','sila','sukha','tanha'}
        self.assertTrue(original <= computed)
        self.assertEqual(self.report['three_collection_bridge_ids'],sorted(computed))

    def test_structural_receipt_and_semantic_gates(self):
        s=next(e for e in self.graph['edges'] if e['source_id']=='iti1#s01')
        wrong={**s,'target_id':'iti2'}
        self.assertEqual(list(verify(self.index,self.nodes,[wrong])[2]),['chapter_membership_mismatch'])
        sem=next(e for e in self.graph['edges'] if e['sutta_ref']=='iti93#s08' and e['source_id']=='metta')
        self.assertEqual((sem['target_id'],sem['relation_type']),('dosa','quells'))
        cross={**sem,'evidence_quote_sinhala':self.receipts['iti93#s07']['sinhala']}
        rev={**sem,'source_id':'dosa','target_id':'metta'}
        self.assertEqual(list(verify(self.index,self.nodes,[cross])[2]),['bilingual_verbatim_receipt_mismatch'])
        self.assertEqual(list(verify(self.index,self.nodes,[rev])[2]),['unsupported_relation_or_endpoints'])

    def test_narrow_bilingual_compound_match(self):
        self.assertEqual(len(ITI_MENTIONS),33)
        self.assertTrue(iti_mention(self.receipts['iti21#s02'],'citta'))
        self.assertFalse(iti_mention({**self.receipts['iti21#s02'],'sinhala':'අන් කරුණ'},'citta'))
        self.assertFalse(iti_mention({'pali':'පපසන්නචිත්තං','sinhala':'පැහැදුණු සිත්'},'citta'))

if __name__=='__main__':
    unittest.main()
