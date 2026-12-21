"""Cūḷavagga boundaries, original ranges, and exact reviewed relationship."""
import copy
import json
from pathlib import Path
import sys
from unittest import TestCase

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw, record_metadata
from ingest_culavagga import build_culavagga
from extract_graph import FINGERPRINT_RULES, edge, extract_nodes
from verify_graph import trusted_index, verify

class CulaVaggaTest(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index=trusted_index()
        cls.cula=cls.index['culavagga']
        cls.src=json.loads(read_raw('kn-snp-2.json'))
        cls.anchors=read_raw('anchors.tsv')

    def test_native_scope_and_complete_verse_coverage(self):
        c=self.cula
        self.assertEqual([s['id'] for s in c['suttas']],[f'snp2.{n}' for n in range(1,15)])
        self.assertEqual((len(c['segments']),c['gatha_rows'],c['prose_rows'],c['range_receipts']),(205,183,25,3))
        self.assertEqual([c['segments'][i]['id'] for i in (0,-1)],['snp2.1#s01','snp2.14#s30'])
        self.assertEqual([v for r in c['segments'] if 'native_verse_number' in r
                           for v in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)],
                         list(range(224,407)))
        self.assertEqual(len(c['documented_crosswalk_rows']),9)
        self.assertEqual({v['upstream_unit'] for v in c['rejected_crosswalk_rows']},{'Snp 2.5','Snp 2.7','Snp 2.12','Snp 2.14'})
        self.assertEqual(c['summary_rows_excluded'],1)

    def test_explicit_printed_ranges_reconstruct_each_source_lane_once(self):
        for p,e,n,ref in [(11,8,301,'snp2.7#s23'),(12,2,306,'snp2.7#s27'),(13,1,316,'snp2.7#s36')]:
            rows=self.cula['segments']; row=next(r for r in rows if r['id']==ref)
            pa=self.src['pages'][p]['pali']['entries']
            si=self.src['pages'][p]['sinh']['entries']
            self.assertEqual(row['pali'],pa[e]['text']+'\n'+pa[e+1]['text'])
            self.assertEqual(row['sinhala'],si[e]['text'])
            self.assertEqual(sum(r['sinhala']==row['sinhala'] for r in rows),1)
            self.assertEqual(record_metadata(self.index)[ref]['bjt_anchor_end'],f'kn-snp-2/{p}-{e+1}')
            self.assertEqual(row['native_verse_end'],n+1)

    def test_tampered_printed_alignment_fails_closed(self):
        b=copy.deepcopy(self.src)
        b['pages'][11]['sinh']['entries'][8]['text']=b['pages'][11]['sinh']['entries'][8]['text'].replace('301-302','301-303',1)
        with self.assertRaisesRegex(ValueError,'combined Sinhala translation disagrees'):
            build_culavagga(json.dumps(b,ensure_ascii=False).encode(),self.anchors)

    def test_reviewed_semantics_preserve_canonical_endpoints_and_verbatim_receipts(self):
        rules=FINGERPRINT_RULES['snp-2']
        rows={r['id']: r for r in self.cula['segments']}
        nodes=extract_nodes(self.index)
        canonical={n['id'] for n in nodes if n.get('node_tier')=='canonical'}
        candidates=[edge(rows[ref],src,dst,kind) for ref,src,dst,kind in rules]
        approved, quarantine, _=verify(self.index,nodes,candidates)
        self.assertFalse(quarantine)
        keys={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']) for e in approved}
        self.assertEqual(keys,set(rules))
        self.assertGreaterEqual(len({(s,t,k) for _,s,t,k in keys}),11)
        self.assertIn(('snp2.1#s12','dhamma','nibbana','leads_to'),keys)
        self.assertIn(('snp2.4#s12','citta','mind_tamed','described_as'),keys)
        for e in approved:
            with self.subTest(ref=e['sutta_ref']):
                row=rows[e['sutta_ref']]
                self.assertIn(e['source_id'],canonical)
                self.assertIn(e['target_id'],canonical)
                self.assertTrue(e['editorial_conditions'])
                self.assertEqual(e['evidence_quote_pali'],row['pali'])
                self.assertEqual(e['evidence_quote_sinhala'],row['sinhala'])
