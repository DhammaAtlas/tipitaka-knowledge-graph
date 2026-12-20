"""Rebuild trusted source index and quarantine any unverified relationship."""
import json
from collections import Counter
from ingest_bjt import INDEX, INPUTS, PIN, build_index, dump, read_raw
from reviewed_lexicon import diagnostics, sides
from reviewed_semantics import V3, fingerprint, summary
from extract_graph import GRAPH, BASELINE_LEX, LEX, SEMANTIC, TYPE_SET, extract

NODE_KEYS={'id','type','name_pali','name_sinhala','name_en','description'}
EDGE_KEYS={'source_id','target_id','relation_type','sutta_ref','evidence_quote_pali','evidence_quote_sinhala','status'}
def verify(index,nodes,candidates):
    expected,_=extract(index)
    expected_by_id={n['id']:n for n in expected}
    known={}
    for n in nodes:
        if set(n)!=NODE_KEYS or not all(isinstance(v,str) and v for v in n.values()) or n['type'] not in TYPE_SET or n['id'] in known or n!=expected_by_id.get(n['id']):
            raise ValueError('Invalid, compromised or duplicate node')
        known[n['id']]=n
    if set(known)!=set(expected_by_id):
        raise ValueError('Missing expected pilot nodes')
    verses={v['id']:v for v in index['verses']}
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
            if s!=ref or t!=row['chapter_id'] or known[s]['type']!='Verse' or known[t]['type']!='Vagga':
                reason='chapter_membership_mismatch'
        elif r=='mentions' and s==ref and t in LEX:
            if not all(sides(row,t,LEX)):
                reason='bilingual_mention_not_matched'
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
    raw_index=build_index(*(read_raw(name) for name in INPUTS))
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
    dump(GRAPH/'verified_graph.json',dict(nodes=[n for n in nodes if n['id'] in connected],edges=ok))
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
    dump(GRAPH/'verification_report.json',report)
    print(json.dumps(report,ensure_ascii=False,indent=2))

