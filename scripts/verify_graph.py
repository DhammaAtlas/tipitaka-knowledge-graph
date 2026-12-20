"""Rebuild trusted source index and quarantine any unverified relationship."""
import json
from collections import Counter
from ingest_bjt import INDEX, INPUTS, PIN, COLLECTIONS, build_corpus, dump, receipt_index, record_metadata
from itivuttaka_graph import SEMANTIC_ITI, iti_mention
from udana_graph import SEMANTIC_UD, contextual_epithet, structure_valid, udana_mention
from reviewed_lexicon import diagnostics, sides
from reviewed_semantics import V3, fingerprint, summary
from report_context import build_context
from extract_graph import GRAPH, BASELINE_LEX, LEX, SEMANTIC, TYPE_SET, extract

NODE_KEYS={'id','type','name_pali','name_sinhala','name_en','description'}
EDGE_KEYS={'source_id','target_id','relation_type','sutta_ref','evidence_quote_pali','evidence_quote_sinhala','status'}
def verify(index,nodes,candidates):
    expected,_=extract(index)
    expected_by_id={n['id']:n for n in expected}
    known={}
    for n in nodes:
        if set(n)!=NODE_KEYS or not all(isinstance(v,str) and v for v in n.values()) or not n['id'].isascii() or n['name_pali'].strip() in {'', '—'} or n['type'] not in TYPE_SET or n['id'] in known or n!=expected_by_id.get(n['id']):
            raise ValueError('Invalid, compromised or duplicate node')
        known[n['id']]=n
    if set(known)!=set(expected_by_id):
        raise ValueError('Missing expected pilot nodes')
    verses=receipt_index(index)
    verified, review, reasons = [],[],Counter()
    seen=set()
    for e in candidates:
        if set(e)!=EDGE_KEYS or not all(isinstance(v,str) for v in e.values()) or e['status'] not in {'verified','needs_review'}:
            raise ValueError('Malformed edge')
        row=verses.get(e['sutta_ref'])
        s,t,r,ref=(e[k] for k in ('source_id','target_id','relation_type','sutta_ref'))
        qp,qs=e['evidence_quote_pali'],e['evidence_quote_sinhala']
        key=(ref,s,t,r)
        reason=None
        if key in seen:
            reason='duplicate_edge'
        elif s not in known or t not in known or not row:
            reason='unknown_node_or_reference'
        elif (qp,qs)!=(row['pali'],row['sinhala']):
            reason='bilingual_verbatim_receipt_mismatch'
        elif r=='part_of':
            if not structure_valid(row,s,t,known):
                reason='chapter_membership_mismatch'
        elif r=='mentions' and s==ref and (t in LEX or ref.startswith('iti')):
            accepted=(iti_mention(row,t) if ref.startswith('iti') else
                      udana_mention(row,t) if ref.startswith('ud') else
                      all(sides(row,t,LEX)) or contextual_epithet(row,t))
            if not accepted:
                reason='bilingual_mention_not_matched'
        elif key in SEMANTIC_ITI:
            if fingerprint(row)!=SEMANTIC_ITI[key][1]:
                reason='reviewed_bilingual_context_mismatch'
        elif key in SEMANTIC_UD:
            if fingerprint(row)!=SEMANTIC_UD[key][1]:
                reason='reviewed_bilingual_context_mismatch'
        elif key in V3:
            if fingerprint(row)!=V3[key][1]:
                reason='reviewed_bilingual_context_mismatch'
        elif key in SEMANTIC:
            pa,si=SEMANTIC[key]
            if not (all(x in qp for x in pa) and all(x in qs for x in si)):
                reason='bilingual_semantic_rule_not_matched'
        else:
            reason='unsupported_relation_or_endpoints'
        seen.add(key)
        if reason:
            reasons[reason]+=1
            review.append({**e,'status':'needs_review'})
        else:
            verified.append({**e,'status':'verified'})
    return verified,review,reasons

def trusted_index():
    raw_index=build_corpus()
    index=json.loads(INDEX.read_text(encoding='utf-8'))
    if index!=raw_index:
        raise ValueError('Processed index differs from reconstruction of the pinned bilingual source')
    return raw_index

if __name__=='__main__':
    # Fail closed for the default CLI: invalidate past outputs before revalidating.
    for name in ('nodes.json','edges.json','needs_review.json','verified_graph.json','verification_report.json'):
        (GRAPH/name).unlink(missing_ok=True)
    index=trusted_index()
    nodes=json.loads((GRAPH/'candidate_nodes.json').read_text(encoding='utf-8'))
    edges=json.loads((GRAPH/'candidate_edges.json').read_text(encoding='utf-8'))
    ok, review, reasons=verify(index,nodes,edges)
    if not ok:
        raise ValueError('Pilot requires at least one verified edge')
    dump(GRAPH/'nodes.json',nodes)
    dump(GRAPH/'edges.json',ok)
    dump(GRAPH/'needs_review.json',review)
    connected={e[k] for e in ok for k in ('source_id','target_id')}
    metadata=record_metadata(index)
    approved_refs={e['sutta_ref'] for e in ok}
    approved_metadata={r:m for r,m in metadata.items() if r in approved_refs}
    dump(GRAPH/'verified_graph.json',dict(nodes=[n for n in nodes if n['id'] in connected],edges=ok,
        anchors={r:m['bjt_anchor'] for r,m in approved_metadata.items()},
        record_metadata=approved_metadata,collections=COLLECTIONS))
    cohort=set()
    old_verified=set()
    for row in index['verses']:
        for term,(pa,si) in BASELINE_LEX.items():
            left=any(x in row['pali'] for x in pa)
            right=any(x in row['sinhala'] for x in si)
            if left!=right:
                cohort.add((row['id'],term))
            elif left and right:
                old_verified.add((row['id'],term))
    now={(e['sutta_ref'],e['target_id']) for e in ok if e['relation_type']=='mentions'}
    report=dict(source_commit=PIN,source_sha256={name:digest for name,(_,digest) in INPUTS.items()},total_verses_indexed=len(index['verses']),unnumbered_summary_rows_excluded=index['unnumbered_summary_rows_excluded'],verses_with_upstream_range=sum(v['upstream_range'] is not None for v in index['verses']),missing_upstream_range=[v['id'] for v in index['verses'] if v['upstream_range'] is None],total_nodes_extracted=len(nodes),total_edges_extracted=len(edges),verified_edges=len(ok),needs_review_edges=len(review),verified_by_relation=dict(Counter(e['relation_type'] for e in ok)),review_reasons=dict(reasons),total_vaggas=len(index['chapters']),curated_entity_nodes=sum(n['type'] in {'Concept','Person'} for n in nodes),verified_connected_nodes=len(connected),fallback_anchor_count=sum(v['anchor_origin']=='bjt_heading_fallback' for v in index['verses']),fallback_anchor_source='native BJT chapter heading and verse coordinates, not CST',original_mention_cohort=dict(originally_flagged=len(cohort),now_verified=len(cohort & now),still_flagged=len(cohort - now),originally_verified=len(old_verified),now_quarantined=len(old_verified-now)))
    report['v2_mention_diagnostics']=diagnostics(ok,review)
    report['semantic_summary']=summary(ok)
    ud=index['udana']
    by_book=dict()
    for book in COLLECTIONS:
        selected=[e for e in ok if metadata[e['sutta_ref']]['collection']==book]
        book_review=[e for e in review if metadata[e['sutta_ref']]['collection']==book]
        by_book[book]=dict(verified_edges=len(selected),needs_review_edges=len(book_review),
            receipt_count=len({e['sutta_ref'] for e in selected}),
            lexical_mentions=sum(e['relation_type']=='mentions' for e in selected),semantic=summary(selected))
    by_book['dhp'].update(verses=len(index['verses']),vaggas=len(index['chapters']),native_heading_fallbacks=14)
    by_book['ud'].update(suttas=len(ud['suttas']),segments=len(ud['segments']),vaggas=len(ud['chapters']),
        cst_mapped_sutta_starts=78,native_heading_fallbacks=['ud6.5','ud6.6'],
        unnumbered_summary_rows_excluded=ud['unnumbered_summary_rows_excluded'],
        sinhala_only_placeholders_excluded=ud['sinhala_only_placeholders_excluded'])
    iti=index['itivuttaka']
    by_book['iti'].update(suttas=len(iti['suttas']),segments=len(iti['segments']),
        vaggas=len(iti['chapters']),nipatas=len(iti['nipatas']),
        first_pair_cst_crosswalks=iti['cst_crosswalk_first_pair'],
        second_pair_cst_crosswalks=iti['cst_crosswalk_second_pair'],
        native_heading_fallbacks=iti['native_heading_fallbacks'],
        pali_only_placeholders_excluded=iti['pali_only_excluded'],
        summary_rows_excluded=len(iti['summary_rows_excluded']),
        book_synopsis_excluded=len(iti['book_synopsis_excluded']))
    concepts={n['id'] for n in nodes if n['type'] in {'Concept','Person','Place','Event'}}
    memberships={k:set() for k in concepts}
    for e in ok:
        for key in ('source_id','target_id'):
            if e[key] in memberships:
                memberships[e[key]].add(metadata[e['sutta_ref']]['collection'])
    report['three_collection_bridge_count']=sum(m==set(COLLECTIONS) for m in memberships.values())
    report['three_collection_bridge_ids']=sorted(k for k,m in memberships.items() if m==set(COLLECTIONS))
    report['collections']=by_book
    report['total_exact_receipts']=len(approved_metadata)
    all_receipts=receipt_index(index)
    report['contextual_epithets_verified']=[{k:e[k] for k in ('sutta_ref','target_id')}
       for e in ok if e['relation_type']=='mentions' and contextual_epithet(all_receipts[e['sutta_ref']],e['target_id'])]
    scopes={key:value[0] for rules in (V3, SEMANTIC_UD, SEMANTIC_ITI) for key,value in rules.items()}
    report['research_context']=build_context(ok,review,nodes,metadata,COLLECTIONS,scopes,PIN,INPUTS)
    dump(GRAPH/'verification_report.json',report)
    print(json.dumps(report,ensure_ascii=False,indent=2))

