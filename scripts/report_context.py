"""Deterministic, quote-free research metadata for humans and model clients."""
from collections import Counter, defaultdict
from packs import ENTITY_TYPES
from source_ranges import source_anchors

ORIGIN = 'https://tipitaka.lk/'


def build_context(verified, quarantine, nodes, metadata, collections, source_commit, input_files):
    """Never serialize verse text, raw candidate relationships, or node descriptions."""
    def citation(ref):
        m = metadata[ref]
        anchors=source_anchors(m)
        return dict(ref=ref, collection=m['collection'], sutta_id=m['sutta_id'],
                    unit=m['kind'], source_pali=ORIGIN+anchors['pali']+'/pali', source_sinhala=ORIGIN+anchors['sinhala']+'/sinh',
                    **{k:m[k] for k in ('bjt_anchor_end','source_entries') if k in m})

    by_entity = defaultdict(lambda: defaultdict(list))
    semantics = []
    ordered = sorted(verified, key=lambda e: (e['sutta_ref'], e['source_id'], e['target_id'], e['relation_type']))
    entities = {n['id']: n for n in nodes if n['type'] in ENTITY_TYPES}
    for e in ordered:
        ref, src, dst, rel = (e[k] for k in ('sutta_ref', 'source_id', 'target_id', 'relation_type'))
        if rel not in {'mentions', 'part_of'}:
            claim=dict(source_id=src, target_id=dst, relation_type=rel,
                       editorial_scope=e['editorial_scope'], evidence_gate=e['evidence_gate'], receipt=citation(ref))
            if 'editorial_conditions' in e:
                claim['editorial_conditions']=e['editorial_conditions']
            semantics.append(claim)
        for node in {src, dst} & entities.keys():
            by_entity[node][metadata[ref]['collection']].append(e)

    canonical_books={key:value.get('canonical_book',key) for key,value in collections.items()}
    hubs = {}
    for node, texts in sorted(by_entity.items()):
        canonical_texts={canonical_books[t] for t in texts}
        if len(canonical_texts) < 2:
            continue
        n = entities[node]
        per_book = {}
        for book in sorted(texts):
            edges = texts[book]
            refs = list(dict.fromkeys(e['sutta_ref'] for e in edges))
            example_refs = list(dict.fromkeys(
                e['sutta_ref'] for e in sorted(edges, key=lambda e: e['relation_type'] == 'mentions')
            ))[:3]
            per_book[book] = dict(verified_edges=len(edges), distinct_receipts=len(refs),
                                  relation_counts=dict(sorted(Counter(e['relation_type'] for e in edges).items())),
                                  sample_receipts=[citation(ref) for ref in example_refs])
        hubs[node] = dict(name_pali=n['name_pali'], name_sinhala=n['name_sinhala'], name_en=n['name_en'],node_tier=n['node_tier'],
                          appears_in_all_collections=set(texts) == set(collections),
                          appears_in_all_canonical_texts=canonical_texts==set(canonical_books.values()), by_collection=per_book)

    review_counts = Counter(metadata.get(e['sutta_ref'], {}).get('collection','unmapped') for e in quarantine)
    return dict(
        schema_version=1,
        scope=dict(
            edition='Buddha Jayanthi Tipitaka (BJT), digitized by Path Nirvana',
            collections={k:v['label'] for k,v in collections.items()},
            coverage='Selected collections and curated relationships, not an exhaustive concordance of the Tipiṭaka.',
            source_commit=source_commit,
            source_files={name:dict(url=f'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/{source_commit}/{location}',sha256=sha)
                          for name,(location,sha) in input_files.items()},
            freshness='Regenerated deterministically by scripts/verify_graph.py from the pinned sources and current graph rules.',
        ),
        evidence_guide=dict(
            part_of='Verified structural membership, not a claim about doctrine.',
            mentions='A bilingual lexical occurrence, not a definition or a semantic assertion.',
            ontology='Canonical labels name shared concepts/figures; contextual phrases name verse-scoped analytic expressions, not canonical headwords. Structural nodes have no tier.',
            editorial_conditions='Editorial scope and conditions describe the reviewed reading; they are not verbatim evidence or general doctrine.',
            semantic='A directed, verse- or segment-scoped editorial reading checked against an exact BJT bilingual receipt; not independent proof of a broader claim.',
            graph_paths='Links may be traversed in reverse for navigation; do not reverse predicates or infer transitivity.',
            no_result='Missing data or a quarantined match does not establish absence in the source. Zero flagged candidates does not establish complete extraction.',
            citation='Cite the exact ref and open both source links. Udāna and Itivuttaka #sNN IDs identify BJT-aligned segments, not canonically numbered verses.',
            translation='The Sinhala source is the BJT translation; it is not a second independent textual witness.',
        ),
        retrieval=dict(
            remote_mcp_url='https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp',
            remote_returns_verbatim_text=False,
            local_returns_verbatim_text=True,
            tools=['search_concepts','compare_concept_across_texts','get_verse_receipt','find_sutta_path'],
        ),
        review_backlog=dict(by_collection={k:review_counts[k] for k in sorted(set(collections)|review_counts.keys())},
                            excluded_from_graph=True),
        semantic_claim_index=semantics,
        cross_text_hubs=hubs,
    )
