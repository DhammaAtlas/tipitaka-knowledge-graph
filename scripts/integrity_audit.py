"""Pure structural audit of verified exports; no source text is reported."""
from collections import Counter, defaultdict
import re

from packs import ENTITY_TYPES
from source_ranges import OPTIONAL_FIELDS, native_anchor, range_endpoints, source_anchors

NON_SEMANTIC={'mentions','part_of'}
SYMMETRIC={'contrasts_with'}
ROUTE_BASE='https://tipitaka.lk/'

def audit_verified_graph(graph, context, catalog_nodes=None):
    nodes, edges = graph['nodes'], graph['edges']
    counts=Counter(n['id'] for n in nodes)
    entities=[n for n in nodes if n['type'] in ENTITY_TYPES]
    language_fields=('name_sinhala','name_pali','name_en')
    def names_complete(node):
        return all(isinstance(node.get(f),str) and node[f].strip() not in {'','—'} for f in language_fields)
    catalog=[n for n in (nodes if catalog_nodes is None else catalog_nodes) if n['type'] in ENTITY_TYPES]
    incomplete_names=sum(not names_complete(n) for n in entities)
    incomplete_catalog_names=sum(not names_complete(n) for n in catalog)
    invalid_tiers=sum(n.get('node_tier') not in {'canonical','contextual_phrase'} for n in entities)
    invalid_catalog_tiers=sum(n.get('node_tier') not in {'canonical','contextual_phrase'} for n in catalog)
    adjacency={name:set() for name in counts}
    invalid_endpoint_edges=0
    edge_keys=Counter()
    explicit_ids=Counter()
    semantic=defaultdict(set)
    edge_refs=set()
    for e in edges:
        src,dst,predicate,ref=(e[k] for k in ('source_id','target_id','relation_type','sutta_ref'))
        edge_keys[ref,src,predicate,dst]+=1
        if 'id' in e:
            explicit_ids[e['id']]+=1
        edge_refs.add(ref)
        if src not in counts or dst not in counts:
            invalid_endpoint_edges+=1
        else:
            adjacency[src].add(dst)
            adjacency[dst].add(src)
        if predicate not in NON_SEMANTIC:
            semantic[src,predicate,dst].add(ref)

    inverted=[]
    same_receipt_symmetric=[]
    for (src,predicate,dst),refs in sorted(semantic.items()):
        if src>=dst:
            continue
        reverse=semantic.get((dst,predicate,src))
        if not reverse:
            continue
        if predicate in SYMMETRIC:
            same_receipt_symmetric.extend((ref,src,predicate,dst) for ref in sorted(refs & reverse))
        else:
            inverted.append((src,predicate,dst))

    unvisited=set(adjacency)
    component_sizes=[]
    while unvisited:
        stack=[unvisited.pop()]
        size=0
        while stack:
            size+=1
            for neighbor in adjacency[stack.pop()] & unvisited:
                unvisited.remove(neighbor)
                stack.append(neighbor)
        component_sizes.append(size)

    anchors,metadata=graph['anchors'],graph['record_metadata']
    collections=graph['collections']
    valid_anchor_refs=set()
    for ref,anchor in anchors.items():
        collection=collections.get(metadata.get(ref,{}).get('collection'),{})
        filename=collection.get('filename')
        if (filename and isinstance(anchor,str) and anchor==metadata[ref].get('bjt_anchor')
            and re.fullmatch(rf'{re.escape(filename)}/(?:0|[1-9][0-9]*)-(?:0|[1-9][0-9]*)',anchor)):
            record=metadata[ref]
            fields=OPTIONAL_FIELDS & record.keys()
            if fields:
                try:
                    begin,end,_=range_endpoints(record['source_entries'])
                    if (begin==end or anchor!=native_anchor(filename,begin)
                        or record.get('bjt_anchor_end')!=native_anchor(filename,end)):
                        raise ValueError('range endpoints differ')
                except (ValueError,KeyError):
                    continue
            valid_anchor_refs.add(ref)

    def context_receipts(value):
        if isinstance(value, dict):
            if any(k in value for k in ('source_pali','source_sinhala')) or {'ref','collection','sutta_id','unit'}<=value.keys():
                yield value
            for item in value.values():
                yield from context_receipts(item)
        elif isinstance(value,list):
            for item in value:
                yield from context_receipts(item)

    claims=context.get('semantic_claim_index',[])
    expected_claims={(ref,src,rel,dst) for (src,rel,dst),refs in semantic.items() for ref in refs}
    observed_claims=Counter((x.get('receipt',{}).get('ref'),x.get('source_id'),x.get('relation_type'),x.get('target_id'))
                            for x in claims if isinstance(x.get('receipt'),dict))
    link_pairs=list(context_receipts(context))
    valid_link_pairs=0
    for receipt in link_pairs:
        ref=receipt.get('ref')
        if ref in valid_anchor_refs:
            m=metadata[ref]
            expected=source_anchors(m)
            if (receipt.get('source_pali')==ROUTE_BASE+expected['pali']+'/pali'
                and receipt.get('source_sinhala')==ROUTE_BASE+expected['sinhala']+'/sinh'
                and all((k in receipt)==(k in m) and receipt.get(k)==m.get(k) for k in OPTIONAL_FIELDS)):
                valid_link_pairs+=1

    errors={
        'isolated_nodes':sum(not (neighbors-{node}) for node,neighbors in adjacency.items()),
        'duplicate_node_ids':sum(n-1 for n in counts.values()),
        'edges_with_unknown_endpoints':invalid_endpoint_edges,
        'duplicate_edge_ids':sum(n-1 for n in edge_keys.values())+sum(n-1 for n in explicit_ids.values()),
        'inverted_duplicate_semantic_triples':len(inverted),
        'symmetric_reverse_duplicates_on_same_receipt':len(same_receipt_symmetric),
        'entities_with_incomplete_labels':incomplete_names,
        'entities_with_invalid_tier':invalid_tiers,
        'catalog_entities_with_incomplete_labels':incomplete_catalog_names,
        'catalog_entities_with_invalid_tier':invalid_catalog_tiers,
        'non_verified_export_edges':sum(e.get('status')!='verified' for e in edges),
        'invalid_or_missing_anchors':len(edge_refs-valid_anchor_refs)+len(set(anchors)-edge_refs)+len(set(metadata)-edge_refs),
        'invalid_public_source_link_pairs':len(link_pairs)-valid_link_pairs,
        'missing_public_claim_receipts':len(expected_claims-observed_claims.keys()),
        'extra_or_repeated_public_claim_receipts':len(observed_claims.keys()-expected_claims)+sum(n-1 for n in observed_claims.values()),
    }
    return dict(status='passed' if not any(errors.values()) else 'failed',**errors,
                nodes_checked=len(nodes),edges_checked=len(edges),entities_checked=len(entities),
                entities_with_complete_labels=len(entities)-incomplete_names,
                catalog_entities_checked=len(catalog),
                catalog_entities_with_complete_labels=len(catalog)-incomplete_catalog_names,
                receipt_anchors_checked=len(edge_refs),public_source_link_pairs_checked=len(link_pairs),
                valid_public_source_link_pairs=valid_link_pairs,weak_components=len(component_sizes),
                weak_component_sizes=sorted(component_sizes,reverse=True),
                identity_policy='Receipt ref + source + predicate + target identifies a graph edge; another receipt may independently cite the same triple.',
                directional_policy='Same-predicate inverse directions are checked for asymmetric semantic relations. Symmetric inverse repeats on the same receipt are also rejected; distinct receipts may corroborate a symmetric relation.',
                source_policy='All anchor patterns must match their pack and metadata. Every published source URL must equal its anchored https://tipitaka.lk path and language suffix.')
