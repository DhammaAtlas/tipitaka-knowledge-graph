"""Asymmetric receipts must be explicit, ordered, and rebuilt from exact pinned rows."""
import json
from copy import deepcopy
from pathlib import Path
import sys
from unittest import TestCase

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import record_metadata
from integrity_audit import audit_verified_graph
from packs import COLLECTIONS, PACKS
from report_context import build_context
from source_ranges import build_multirow_receipt, source_anchors, verify_source_ranges
from verify_graph import trusted_index, verify
from extract_graph import extract_nodes

def rows(*strings):
    return dict(entries=[dict(text=s,type='paragraph') for s in strings])

def coords(*values):
    return [dict(page_idx=p,entry_idx=e) for p,e in values]

class SourceRangeTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.book=dict(filename='kn-dhp',pages=[dict(pali=rows(' පළමු ', 'දෙවැනි'),sinh=rows('මැද',' එක් සිංහල '))])
        cls.locators=dict(pali=coords((0,0),(0,1)),sinhala=coords((0,1)))
        cls.range=build_multirow_receipt(cls.book,cls.locators)

    def test_lopsided_alignment_lossless_and_language_specific_anchors(self):
        self.assertEqual(self.range['pali'],' පළමු \nදෙවැනි')
        self.assertEqual(self.range['sinhala'],' එක් සිංහල ')
        self.assertEqual(self.range['bjt_anchor'],'kn-dhp/0-0')
        self.assertEqual(self.range['bjt_anchor_end'],'kn-dhp/0-1')
        self.assertEqual(source_anchors(self.range),dict(pali='kn-dhp/0-0',sinhala='kn-dhp/0-1'))
        verify_source_ranges(self.book,[dict(self.range,id='dhp1')])
        for changed in (
            dict(self.range,pali='පළමු\nදෙවැනි'),
            dict(self.range,bjt_anchor_end='kn-dhp/0-0'),
        ):
            with self.assertRaises(ValueError):
                verify_source_ranges(self.book,[dict(changed,id='dhp1')])
        for invalid in (
            dict(self.locators,pali=coords((0,1),(0,0))),
            dict(self.locators,pali=coords((0,0),(0,0))),
            dict(self.locators,sinhala=coords((0,99))),
            dict(self.locators,sinhala=coords((0,0)),pali=coords((0,0))),
        ):
            with self.assertRaises(ValueError):
                build_multirow_receipt(self.book,invalid)

    def test_range_reaches_metadata_and_exact_edge_gate(self):
        index=trusted_index()
        index['verses'][0].update(self.range)
        md=record_metadata(index)
        self.assertEqual(md['dhp1']['source_entries'],self.locators)
        self.assertNotIn('source_entries',md['dhp2'])
        nodes=extract_nodes(index)
        edge=dict(source_id='dhp1',target_id='dhp-vagga-01',relation_type='part_of',
                  sutta_ref='dhp1',status='needs_review',evidence_quote_pali=self.range['pali'],
                  evidence_quote_sinhala=self.range['sinhala'])
        self.assertEqual(len(verify(index,nodes,[edge])[0]),1)
        forged=dict(edge,evidence_quote_pali='පළමු දෙවැනි')
        _,held,reasons=verify(index,nodes,[forged])
        self.assertEqual(len(held),1)
        self.assertEqual(reasons['bilingual_verbatim_receipt_mismatch'],1)

    def test_ranged_public_receipt_uses_exact_per_language_links(self):
        ref='dhp1'
        meta={ref:dict(collection='dhp',sutta_id=ref,kind='verse',
                       **{k:self.range[k] for k in ('bjt_anchor','bjt_anchor_end','source_entries')})}
        nodes=[dict(id=id,type='Concept',name_pali='පාලි',name_sinhala='සිංහල',name_en=id,node_tier='canonical')
               for id in ('a','b')]
        edge=dict(source_id='a',target_id='b',relation_type='causes',sutta_ref=ref,
                  status='verified',editorial_scope='Fixture only',evidence_gate='explicit_bilingual_rule')
        context=build_context([edge],[],nodes,meta,COLLECTIONS,'fixture',{})
        cite=context['semantic_claim_index'][0]['receipt']
        self.assertEqual(cite['source_pali'],'https://tipitaka.lk/kn-dhp/0-0/pali')
        self.assertEqual(cite['source_sinhala'],'https://tipitaka.lk/kn-dhp/0-1/sinh')
        self.assertEqual(cite['source_entries'],self.locators)
        graph=dict(nodes=nodes,edges=[edge],anchors={ref:'kn-dhp/0-0'},record_metadata=meta,collections=COLLECTIONS)
        self.assertEqual(audit_verified_graph(graph,context)['status'],'passed')
        corrupted=deepcopy(context)
        corrupted['semantic_claim_index'][0]['receipt'].pop('source_entries')
        self.assertEqual(audit_verified_graph(graph,corrupted)['invalid_public_source_link_pairs'],1)

    def test_pack_public_fields_and_warning(self):
        for p in PACKS:
            self.assertEqual(set(p.title),{'si','pi','en'})
            self.assertTrue(p.page_count>0 and p.max_source_bytes>0)
            self.assertEqual(p.title['en'],p.label)
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        balance=report['ontology_balance']
        self.assertEqual((balance['canonical'],balance['contextual_phrase']),(179,82))
        self.assertAlmostEqual(balance['canonical_to_contextual_ratio'],179/82,places=6)
        self.assertIsNone(balance['warning'])
