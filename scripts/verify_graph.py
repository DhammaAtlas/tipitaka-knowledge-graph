"""Rebuild trusted source index and quarantine any unverified relationship."""
import json
from collections import Counter
from ingest_bjt import INDEX, INPUTS, PIN, COLLECTIONS, build_corpus, dump, receipt_index, record_metadata
from udana_graph import contextual_epithet
from packs import PACKS, ENTITY_TYPES, EDITORIAL_CONDITIONS
from reviewed_lexicon import diagnostics, canonical_sides
from ontology_headwords import SENSE_OVERLAP, EXACT_FORMS
from reviewed_semantics import fingerprint, summary
from report_context import build_context
from integrity_audit import audit_verified_graph
from extract_graph import GRAPH, BASELINE_LEX, LEX, SEMANTIC, TYPE_SET, extract_nodes, mention_sides, TERMS, CANONICAL_TERMS, FINGERPRINT_RULES

NODE_KEYS={'id','type','name_pali','name_sinhala','name_en','description'}
EDGE_KEYS={'source_id','target_id','relation_type','sutta_ref','evidence_quote_pali','evidence_quote_sinhala','status'}
# Bilingual spellings in these exact new receipts name people, a monastery,
# or a royal title; they do not attest the canonical concept.
BV_NAME_OVERLAP={
    ('bv25.25#s19','bhikkhu'),('bv25.27#s07','wheel'),
    ('bv25.25#s19','citta'),('bv25.26#s01','tanha'),
    ('bv25.26#s12','dhamma'),('bv25.26#s18','dhamma'),
    ('bv22.22#s18','citta'),('bv22.23#s20','citta'),('bv22.24#s24','citta'),
    ('bv22.24#s01','dhamma'),('bv22.24#s11','dhamma'),('bv22.24#s11','kusala'),
    ('bv19.19#s21','citta'),('bv19.20#s20','citta'),
    ('bv19.20#s34','citta'),('bv19.21#s23','citta'),
    ('bv16.16#s01','dhamma'),('bv16.17#s21','citta'),
    ('bv16.18#s17','citta'),('bv16.18#s31','dhamma'),
    ('bv13.13#s20','citta'),('bv13.14#s19','citta'),('bv13.15#s18','citta'),
    ('bv13.13#s33','dhamma'),('bv13.13#s34','dhamma'),('bv13.14#s32','dhamma'),
    ('bv13.15#s01','dhamma'),('bv13.15#s03','dhamma'),('bv13.15#s06','dhamma'),
    ('bv13.15#s25','dhamma'),('bv13.15#s29','dhamma'),('bv13.15#s30','dhamma'),
    ('bv13.15#s37','dhamma'),('bv13.15#s27','punna'),
    ('bv10.10#s20','citta'),('bv10.11#s21','citta'),('bv10.12#s23','citta'),('bv10.12#s42','citta'),
    ('bv10.11#s39','wheel'),('bv10.12#s11','wheel'),('bv10.12#s48','sila'),
    ('bv7.7#s22','citta'),('bv7.8#s21','citta'),('bv7.9#s23','citta'),
    ('bv7.7#s41','dhamma'),('bv7.8#s41','dhamma'),
    ('bv7.9#s02','wheel'),('bv7.9#s12','vera'),
}
EXPLICIT_SCOPES={
 ('dhp21','appamada','pamada','contrasts_with'):'Heedfulness and heedlessness are contrasted through their outcomes.',
 ('dhp35','mind_tamed','sukha','leads_to'):'The verse associates a tamed mind with happiness.',
 ('dhp282','training','panna','leads_to'):'Meditative application is associated with the arising of wisdom.',
 ('dhp338','tanha','dukkha','causes'):'Suffering recurs as long as the underlying tendency to craving is not removed.',
 ('dhp354','tanha_ending','dukkha','quells'):'The verse associates the ending of craving with overcoming suffering.',
 ('dhp277','sankhara','anicca','described_as'):'The verse describes formations as impermanent.',
 ('dhp278','sankhara','dukkha','described_as'):'The verse describes formations as suffering.',
 ('dhp5','avera','vera','quells'):'Non-hostility, rather than hostility, ends hostility.',
 ('dhp279','dhamma','anatta','described_as'):'The Pāli and BJT Sinhala render the scope differently; verify the bilingual gate before using this reading.',
}

def structural_match(row,s,t,nodes,record_kind,first_segment_refs):
    st,tt=nodes[s]['type'],nodes[t]['type']
    if record_kind=='verse':
        return st=='Verse' and tt=='Vagga' and s==row['id'] and t==row['chapter_id']
    if st=='Segment':
        return s==row['id'] and t==row['sutta_id'] and tt=='Sutta'
    return st=='Sutta' and tt=='Vagga' and s==row['sutta_id'] and row['id']==first_segment_refs.get(s) and t==row['chapter_id']

def semantic_metadata(adapter,key):
    rule=FINGERPRINT_RULES[adapter].get(key)
    result=dict(editorial_scope=rule[0] if rule else EXPLICIT_SCOPES[key],
                evidence_gate='reviewed_bilingual_fingerprint' if rule else 'explicit_bilingual_rule')
    if key in EDITORIAL_CONDITIONS:
        result['editorial_conditions']=EDITORIAL_CONDITIONS[key]
    return result

def mention_telemetry(index,accepted,quarantined):
    """Common one- or two-sided candidate accounting; legacy Dhp extras stay separate."""
    meta=record_metadata(index)
    indexed=receipt_index(index)
    report={}
    for pack in PACKS:
        counter=Counter()
        for result,edges in (('verified',accepted),('quarantined',quarantined)):
            for e in edges:
                ref=e['sutta_ref']
                if (e['relation_type']!='mentions' or ref not in meta or meta[ref]['collection']!=pack.id):
                    continue
                left,right=mention_sides(pack.adapter,indexed[ref],e['target_id'])
                stage='bilingual' if left and right else 'pali_only' if left else 'sinhala_only' if right else 'legacy_only'
                counter[stage,result]+=1
        common=('bilingual','pali_only','sinhala_only')
        by_stage={stage:{out:counter[stage,out] for out in ('verified','quarantined')}
                  for stage in (*common,'legacy_only')}
        checked=len(pack.rows(index))
        approved=sum(counter[stage,'verified'] for stage in common)
        held=sum(counter[stage,'quarantined'] for stage in common)
        report[pack.id]=dict(eligible_records=checked,enabled_lexical_targets=len(TERMS[pack.adapter]),
            canonical_targets_scanned=len(CANONICAL_TERMS),
            canonical_record_target_pairs=checked*len(CANONICAL_TERMS),
            eligible_record_target_pairs=checked*len(TERMS[pack.adapter]),
            common_candidates=approved+held,common_verified=approved,common_quarantined=held,by_stage=by_stage)
    return report

def common_probe_telemetry(index):
    """One identical normalized matcher and target inventory; diagnostic only."""
    target_ids=sorted(CANONICAL_TERMS)
    output={}
    for pack in PACKS:
        rows=pack.rows(index)
        counts=dict.fromkeys(('bilingual','pali_only','sinhala_only','neither'),0)
        for row in rows:
            for key in target_ids:
                a,b=canonical_sides(row,key,CANONICAL_TERMS)
                stage='bilingual' if a and b else 'pali_only' if a else 'sinhala_only' if b else 'neither'
                counts[stage]+=1
        output[pack.id]=dict(eligible_records=len(rows),eligible_record_target_pairs=len(rows)*len(target_ids),
                             **counts)
    return dict(target_ids=target_ids,matcher='identical_portable_canonical_sides',books=output,
                scope='Diagnostic only: does not create or verify an edge. Dhammapada uses complete numbered verses; Udana and Itivuttaka use individual aligned BJT segments.')

def verify(index,nodes,candidates):
    expected=extract_nodes(index)
    expected_by_id={n['id']:n for n in expected}
    known={}
    for n in nodes:
        if set(n)!=(NODE_KEYS|({'node_tier'} if n.get('type') in ENTITY_TYPES else set())) or not all(isinstance(v,str) and v for v in n.values()) or not n['id'].isascii() or n['name_pali'].strip() in {'', '—'} or n['type'] not in TYPE_SET or n['id'] in known or n!=expected_by_id.get(n['id']):
            raise ValueError('Invalid, compromised or duplicate node')
        known[n['id']]=n
    if set(known)!=set(expected_by_id):
        raise ValueError('Missing expected pilot nodes')
    verses=receipt_index(index)
    by_ref={row['id']:pack for pack in PACKS for row in pack.rows(index)}
    first_segment_refs={s['id']:s['first_segment_ref'] for pack in PACKS for s in pack.section(index).get('suttas',())}
    verified, review, reasons = [],[],Counter()
    seen=set()
    for e in candidates:
        supplied_meta={'editorial_scope','editorial_conditions','evidence_gate','review_reason'}
        if set(e)-supplied_meta!=EDGE_KEYS or not all(isinstance(e[k],str) for k in EDGE_KEYS) or e['status'] not in {'verified','needs_review'}:
            raise ValueError('Malformed edge')
        # Derive presentation fields again rather than trusting caller-supplied metadata.
        e={k:v for k,v in e.items() if k in EDGE_KEYS}
        row=verses.get(e['sutta_ref'])
        s,t,r,ref=(e[k] for k in ('source_id','target_id','relation_type','sutta_ref'))
        qp,qs=e['evidence_quote_pali'],e['evidence_quote_sinhala']
        key=(ref,s,t,r)
        reason=None
        editorial={}
        pack=by_ref.get(ref)
        if key in seen:
            reason='duplicate_edge'
        elif s not in known or t not in known or not row:
            reason='unknown_node_or_reference'
        elif (qp,qs)!=(row['pali'],row['sinhala']):
            reason='bilingual_verbatim_receipt_mismatch'
        elif r=='part_of':
            if not structural_match(row,s,t,known,pack.record_kind,first_segment_refs):
                reason='chapter_membership_mismatch'
        elif r=='mentions' and s==ref and t in TERMS[pack.adapter]:
            if (ref,t) in BV_NAME_OVERLAP:
                reason='reviewed_name_or_title_overlap'
            elif (ref,t) in SENSE_OVERLAP:
                reason=SENSE_OVERLAP[ref,t]
            elif not all(mention_sides(pack.adapter,row,t)):
                reason='bilingual_mention_not_matched'
        elif key in FINGERPRINT_RULES[pack.adapter]:
            if fingerprint(row)!=FINGERPRINT_RULES[pack.adapter][key][1]:
                reason='reviewed_bilingual_context_mismatch'
            else:
                editorial=semantic_metadata(pack.adapter,key)
        elif pack.adapter=='dhp' and key in SEMANTIC:
            pa,si=SEMANTIC[key]
            if not (all(x in qp for x in pa) and all(x in qs for x in si)):
                reason='bilingual_semantic_rule_not_matched'
            else:
                editorial=semantic_metadata(pack.adapter,key)
        else:
            reason='unsupported_relation_or_endpoints'
        seen.add(key)
        if reason:
            reasons[reason]+=1
            review.append({**e,'status':'needs_review','review_reason':reason})
        else:
            verified.append({**e,**editorial,'status':'verified'})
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
    connected={e[k] for e in ok for k in ('source_id','target_id')}
    metadata=record_metadata(index)
    approved_refs={e['sutta_ref'] for e in ok}
    approved_metadata={r:m for r,m in metadata.items() if r in approved_refs}
    verified_graph=dict(nodes=[n for n in nodes if n['id'] in connected],edges=ok,
        anchors={r:m['bjt_anchor'] for r,m in approved_metadata.items()},
        record_metadata=approved_metadata,collections=COLLECTIONS)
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
    telemetry=mention_telemetry(index,ok,review)
    by_book=dict()
    for book in COLLECTIONS:
        selected=[e for e in ok if metadata[e['sutta_ref']]['collection']==book]
        book_review=[e for e in review if metadata.get(e['sutta_ref'],{}).get('collection')==book]
        by_book[book]=dict(verified_edges=len(selected),needs_review_edges=len(book_review),
            receipt_count=len({e['sutta_ref'] for e in selected}),
            lexical_mentions=sum(e['relation_type']=='mentions' for e in selected),semantic=summary(selected),
            candidate_edges=len(selected)+len(book_review),
            review_reasons=dict(sorted(Counter(e['review_reason'] for e in book_review).items())),
            mention_telemetry=telemetry[book])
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
    snp=index['suttanipata']
    by_book['snp'].update(scope='Sn 1 Uragavagga only; not the complete Sutta Nipāta.',
        suttas=len(snp['suttas']),segments=len(snp['segments']),vaggas=len(snp['chapters']),
        numbered_gatha_rows=snp['gatha_rows'],prose_rows=snp['prose_rows'],
        summary_rows_excluded=snp['summary_rows_excluded'],
        documented_crosswalk_rows=snp['documented_crosswalk_rows'],
        rejected_crosswalk_rows=snp['rejected_crosswalk_rows'])
    cula=index['culavagga']
    by_book['snp-2'].update(scope='Sn 2 Cūḷavagga only, physical shard of Sutta Nipāta; other chapters are accounted for separately.',
        canonical_book='snp',suttas=len(cula['suttas']),segments=len(cula['segments']),vaggas=len(cula['chapters']),
        numbered_gatha_rows=cula['gatha_rows'],prose_rows=cula['prose_rows'],range_receipts=cula['range_receipts'],
        summary_rows_excluded=cula['summary_rows_excluded'],
        documented_crosswalk_rows=cula['documented_crosswalk_rows'],rejected_crosswalk_rows=cula['rejected_crosswalk_rows'])
    maha=index['mahavagga_snp']
    by_book['snp-3'].update(scope='Sn 3 Mahāvagga only; a physical shard of Sutta Nipāta. Other chapters are accounted for separately.',
        canonical_book='snp',suttas=len(maha['suttas']),segments=len(maha['segments']),vaggas=len(maha['chapters']),
        numbered_gatha_rows=maha['gatha_rows'],prose_rows=maha['prose_rows'],range_receipts=maha['range_receipts'],
        summary_rows_excluded=maha['summary_rows_excluded'], documented_crosswalk_rows=maha['documented_crosswalk_rows'],
        rejected_crosswalk_rows=maha['rejected_crosswalk_rows'])
    attha=index['atthakavagga_snp']
    by_book['snp-4'].update(scope='Sn 4 Aṭṭhakavagga only; a physical shard of Sutta Nipāta.',
        canonical_book='snp',suttas=len(attha['suttas']),segments=len(attha['segments']),vaggas=len(attha['chapters']),
        numbered_gatha_rows=attha['gatha_rows'],prose_rows=attha['prose_rows'],range_receipts=attha['range_receipts'],
        summary_rows_excluded=attha['summary_rows_excluded'], documented_crosswalk_rows=attha['documented_crosswalk_rows'],
        editorial_labels_excluded=attha['editorial_labels_excluded'], rejected_crosswalk_rows=attha['rejected_crosswalk_rows'])
    para=index['parayanavagga_snp']
    by_book['snp-5'].update(scope='Sn 5 Pārāyanavagga only; a physical shard of Sutta Nipāta.',
        canonical_book='snp',suttas=len(para['suttas']),segments=len(para['segments']),vaggas=len(para['chapters']),
        numbered_gatha_rows=para['gatha_rows'],prose_rows=para['prose_rows'],range_receipts=para['range_receipts'],
        documented_crosswalk_rows=para['documented_crosswalk_rows'],
        rejected_crosswalk_rows=para['rejected_crosswalk_rows'])
    thag=index['theragatha_one']
    by_book['thag'].update(scope='Theragāthā Ekakanipāta only; later nipātas have their own shards.',
        suttas=len(thag['suttas']),segments=len(thag['segments']),book_groups=len(thag['chapters']),
        numbered_gatha_rows=thag['gatha_rows'],prose_rows=thag['prose_rows'],range_receipts=thag['range_receipts'],
        documented_crosswalk_starts=thag['documented_crosswalk_rows'],native_verse_fallbacks=thag['native_fallbacks'])
    two=index['theragatha_two']
    by_book['thag-2'].update(scope='Theragāthā Dukanipāta only; shared physical source with Ekakanipāta.',
        suttas=len(two['suttas']),segments=len(two['segments']),book_groups=len(two['chapters']),
        numbered_gatha_rows=two['gatha_rows'],prose_rows=two['prose_rows'],range_receipts=two['range_receipts'],
        documented_crosswalk_starts=two['documented_crosswalk_starts'])
    three=index['theragatha_three']
    by_book['thag-3'].update(scope='Theragāthā Tikanipāta only; shared physical source with Ekakanipāta and Dukanipāta.',
        suttas=len(three['suttas']),segments=len(three['segments']),book_groups=len(three['chapters']),
        numbered_gatha_rows=three['gatha_rows'],prose_rows=three['prose_rows'],range_receipts=three['range_receipts'],
        documented_crosswalk_starts=three['documented_crosswalk_starts'])
    four=index['theragatha_four']
    by_book['thag-4'].update(scope='Theragāthā Catukkanipāta only; shared physical source with earlier nipātas.',
        suttas=len(four['suttas']),segments=len(four['segments']),book_groups=len(four['chapters']),
        numbered_gatha_rows=four['gatha_rows'],prose_rows=four['prose_rows'],range_receipts=four['range_receipts'],
        documented_crosswalk_starts=four['documented_crosswalk_starts'])
    five=index['theragatha_five']
    by_book['thag-5'].update(scope='Theragāthā Pañcakanipāta only; shared physical source with earlier nipātas.',
        suttas=len(five['suttas']),segments=len(five['segments']),book_groups=len(five['chapters']),
        numbered_gatha_rows=five['gatha_rows'],prose_rows=five['prose_rows'],range_receipts=five['range_receipts'],
        documented_crosswalk_starts=five['documented_crosswalk_starts'],native_verse_fallbacks=five['native_fallbacks'])
    six=index['theragatha_six']
    by_book['thag-6'].update(scope='Theragāthā Chakkanipāta only; shared physical source with earlier nipātas.',
        suttas=len(six['suttas']),segments=len(six['segments']),book_groups=len(six['chapters']),
        numbered_gatha_rows=six['gatha_rows'],prose_rows=six['prose_rows'],range_receipts=six['range_receipts'],
        documented_crosswalk_starts=six['documented_crosswalk_starts'])
    seven=index['theragatha_seven']
    by_book['thag-7'].update(scope='Theragāthā Sattakanipāta only; shared physical source with earlier nipātas.',
        suttas=len(seven['suttas']),segments=len(seven['segments']),book_groups=len(seven['chapters']),
        numbered_gatha_rows=seven['gatha_rows'],prose_rows=seven['prose_rows'],range_receipts=seven['range_receipts'],
        documented_crosswalk_starts=seven['documented_crosswalk_starts'])
    eight=index['theragatha_eight']
    by_book['thag-8'].update(scope='Theragāthā Aṭṭhakanipāta only; shared physical source with earlier nipātas.',
        suttas=len(eight['suttas']),segments=len(eight['segments']),book_groups=len(eight['chapters']),
        numbered_gatha_rows=eight['gatha_rows'],prose_rows=eight['prose_rows'],range_receipts=eight['range_receipts'],
        documented_crosswalk_starts=eight['documented_crosswalk_starts'])
    nine=index['theragatha_nine']
    by_book['thag-9'].update(scope='Theragāthā Navakanipāta only; shared physical source with earlier nipātas.',
        suttas=len(nine['suttas']),segments=len(nine['segments']),book_groups=len(nine['chapters']),
        numbered_gatha_rows=nine['gatha_rows'],prose_rows=nine['prose_rows'],range_receipts=nine['range_receipts'],
        documented_crosswalk_starts=nine['documented_crosswalk_starts'])
    ten=index['theragatha_ten']
    by_book['thag-10'].update(scope='Theragāthā Dasakanipāta only; shared physical source with earlier nipātas.',
        suttas=len(ten['suttas']),segments=len(ten['segments']),book_groups=len(ten['chapters']),
        numbered_gatha_rows=ten['gatha_rows'],prose_rows=ten['prose_rows'],range_receipts=ten['range_receipts'],
        documented_crosswalk_starts=ten['documented_crosswalk_starts'])
    for n in (11,12,13,40,50,60,70):
        part=index[f'theragatha_nipata_{n}']
        by_book[f'thag-{n}'].update(scope=f'Theragāthā chapter {n} only; shared second physical source.',
            suttas=len(part['suttas']),segments=len(part['segments']),book_groups=len(part['chapters']),
            numbered_gatha_rows=part['gatha_rows'],prose_rows=part['prose_rows'],range_receipts=part['range_receipts'],
            documented_crosswalk_starts=part['documented_crosswalk_starts'])
    thig=index['therigatha_opening']
    by_book['thig'].update(scope='Therīgāthā nipātas 1–2 only; native BJT pins and opening-shard-local IDs.',
        suttas=len(thig['suttas']),segments=len(thig['segments']),book_groups=len(thig['chapters']),
        numbered_gatha_rows=thig['gatha_rows'],prose_rows=thig['prose_rows'],range_receipts=thig['range_receipts'],
        documented_crosswalk_starts=thig['documented_crosswalk_starts'])
    thig_part=index['therigatha_three_four']
    by_book['thig-3-4'].update(scope='Therīgāthā nipātas 3–4 (BJT verses 39–66); native BJT pins and shard-local IDs.',
        suttas=len(thig_part['suttas']),segments=len(thig_part['segments']),book_groups=len(thig_part['chapters']),
        numbered_gatha_rows=thig_part['gatha_rows'],prose_rows=thig_part['prose_rows'],range_receipts=thig_part['range_receipts'],
        documented_crosswalk_starts=thig_part['documented_crosswalk_starts'])
    thig_five=index['therigatha_five']
    by_book['thig-5'].update(scope='Therīgāthā Pañcakanipāta (BJT verses 67–126); native BJT pins and shard-local IDs.',
        suttas=len(thig_five['suttas']),segments=len(thig_five['segments']),book_groups=len(thig_five['chapters']),
        numbered_gatha_rows=thig_five['gatha_rows'],prose_rows=thig_five['prose_rows'],range_receipts=thig_five['range_receipts'],
        documented_crosswalk_starts=thig_five['documented_crosswalk_starts'])
    thig_six=index['therigatha_six']
    by_book['thig-6'].update(scope='Therīgāthā Chakkanipāta (BJT verses 127–174); 170–171 share one Sinhala paragraph.',
        suttas=len(thig_six['suttas']),segments=len(thig_six['segments']),book_groups=len(thig_six['chapters']),
        numbered_gatha_rows=thig_six['gatha_rows'],prose_rows=thig_six['prose_rows'],range_receipts=thig_six['range_receipts'],
        documented_crosswalk_starts=thig_six['documented_crosswalk_starts'])
    thig_seven=index['therigatha_seven']
    by_book['thig-7'].update(scope='Therīgāthā Sattanipāta (BJT verses 175–195); native BJT pins and shard-local IDs.',
        suttas=len(thig_seven['suttas']),segments=len(thig_seven['segments']),book_groups=len(thig_seven['chapters']),
        numbered_gatha_rows=thig_seven['gatha_rows'],prose_rows=thig_seven['prose_rows'],range_receipts=thig_seven['range_receipts'],
        documented_crosswalk_starts=thig_seven['documented_crosswalk_starts'])
    thig_part=index['therigatha_eight_eleven']
    by_book['thig-8-11'].update(scope='Therīgāthā native nipātas 8, 9, 11, 12, 16, 20, 30, 40 and Mahānipāta (BJT verses 196–521; book tally and closing colophon excluded); 247–248 form one conditional passage and 309–310 share one Sinhala paragraph. The existing shard and earlier receipt IDs are preserved.',
        suttas=len(thig_part['suttas']),segments=len(thig_part['segments']),book_groups=len(thig_part['chapters']),
        numbered_gatha_rows=thig_part['gatha_rows'],prose_rows=thig_part['prose_rows'],range_receipts=thig_part['range_receipts'],
        documented_crosswalk_starts=thig_part['documented_crosswalk_starts'])
    vv=index['vimanavatthu_opening']
    by_book['vv'].update(scope='Pīṭhavagga, BJT verses 1–155 and Uttarā’s concluding prose. Chapter summary excluded.',
        suttas=len(vv['suttas']),segments=len(vv['segments']),book_groups=1,numbered_gatha_rows=vv['gatha_rows'],
        numbered_verses=155,prose_rows=vv['prose_rows'],range_receipts=vv['range_receipts'],paired_number_ranges=vv['paired_number_ranges'])
    vv2=index['vimanavatthu_cittalata']
    by_book['vv-2'].update(scope='Cittalatāvagga, BJT verses 156–282 plus Lakhumā’s closing prose. Chapter tally and recitation colophon excluded.',
        suttas=len(vv2['suttas']),segments=len(vv2['segments']),book_groups=1,numbered_gatha_rows=vv2['gatha_rows'],
        numbered_verses=127,prose_rows=vv2['prose_rows'],range_receipts=vv2['range_receipts'],paired_number_ranges=vv2['paired_number_ranges'])
    vv3=index['vimanavatthu_paricchattaka']
    by_book['vv-3'].update(scope='Pāricchattakavagga, BJT numbered slots 283–689. Guttila has ten native abbreviated receipts, not fully printed stanzas. Editorial expansion note and chapter tally excluded.',
        suttas=len(vv3['suttas']),segments=len(vv3['segments']),book_groups=1,numbered_gatha_rows=vv3['gatha_rows'],
        numbered_verse_slots=407,fully_printed_numbered_verses=407-vv3['abbreviated_numbered_verse_slots'],
        prose_rows=vv3['prose_rows'],range_receipts=vv3['range_receipts'],paired_number_ranges=vv3['paired_number_ranges'],
        abbreviated_range_receipts=vv3['abbreviated_range_receipts'],abbreviated_numbered_verse_slots=vv3['abbreviated_numbered_verse_slots'],
        editorial_expansion_notes_excluded=vv3['editorial_expansion_notes_excluded'])
    vv4=index['vimanavatthu_manjettaka']
    by_book['vv-4'].update(scope='Mañjeṭṭhakavagga, BJT verses 690–857. Native second-recitation marker and chapter tally excluded.',
        suttas=len(vv4['suttas']),segments=len(vv4['segments']),book_groups=1,numbered_gatha_rows=vv4['gatha_rows'],
        fully_printed_numbered_verses=vv4['gatha_rows'],prose_rows=vv4['prose_rows'],range_receipts=vv4['range_receipts'],
        paired_number_ranges=vv4['paired_number_ranges'],recitation_markers_excluded=vv4['recitation_markers_excluded'])
    vv5=index['vimanavatthu_maharatha']
    by_book['vv-5'].update(scope='Mahārathavagga, BJT verses 858–1048. The chapter tally and third-recitation colophon are excluded; 1042–1043 retain one shared Sinhala translation.',
        suttas=len(vv5['suttas']),segments=len(vv5['segments']),book_groups=1,numbered_gatha_rows=vv5['gatha_rows'],
        fully_printed_numbered_verses=191,prose_rows=vv5['prose_rows'],range_receipts=vv5['range_receipts'],
        paired_number_ranges=vv5['paired_number_ranges'])
    vv6=index['vimanavatthu_payasi']
    by_book['vv-6'].update(scope='Pāyāsivagga, BJT verses 1049–1114. Ten poems, with the native unnumbered chapter tally excluded.',
        suttas=len(vv6['suttas']),segments=len(vv6['segments']),book_groups=1,numbered_gatha_rows=vv6['gatha_rows'],
        fully_printed_numbered_verses=vv6['gatha_rows'],prose_rows=vv6['prose_rows'],range_receipts=vv6['range_receipts'],
        paired_number_ranges=vv6['paired_number_ranges'])
    vv7=index['vimanavatthu_sunikkhitta']
    by_book['vv-7'].update(scope='Sunikkhittavagga, BJT 1115–1291, eleven poems. Four paired ranges retain two Pāli rows for one Sinhala paragraph; the book colophon is excluded.',
        suttas=len(vv7['suttas']),segments=len(vv7['segments']),book_groups=1,numbered_gatha_rows=vv7['gatha_rows'],
        fully_printed_numbered_verses=177,prose_rows=vv7['prose_rows'],range_receipts=vv7['range_receipts'],
        paired_number_ranges=vv7['paired_number_ranges'])
    pv=index['petavatthu_uraga']
    by_book['pv'].update(scope='Uragavagga, BJT verses 1–94, twelve poems. Sinhala-only speaker notes and the native chapter tally are not separate paired receipts.',
        suttas=len(pv['suttas']),segments=len(pv['segments']),book_groups=1,numbered_gatha_rows=pv['gatha_rows'],
        fully_printed_numbered_verses=94,prose_rows=pv['prose_rows'],range_receipts=pv['range_receipts'],
        editorial_labels_excluded=pv['editorial_labels_excluded'])
    pv2=index['petavatthu_ubbari']
    by_book['pv-2'].update(scope='Ubbarīvagga, BJT numbered entries 95–391, thirteen poems. Twelve shared Sinhala passages retained across their exact consecutive Pāli rows. Speaker cues and chapter tally excluded.',
        suttas=len(pv2['suttas']),segments=len(pv2['segments']),book_groups=1,numbered_pali_entries=297,
        numbered_gatha_rows=pv2['gatha_rows'],prose_rows=pv2['prose_rows'],range_receipts=pv2['range_receipts'],
        editorial_labels_excluded=pv2['editorial_labels_excluded'],recitation_markers_excluded=pv2['recitation_markers_excluded'])
    pv3=index['petavatthu_cula']
    by_book['pv-3'].update(scope='Cūḷavagga: BJT numbered verses 392–525, ten poems. Four shared Sinhala paragraphs retain each complete consecutive Pāli pair. Speaker cues, recitation marker, and chapter tally excluded.',
        suttas=len(pv3['suttas']),segments=len(pv3['segments']),book_groups=1,numbered_pali_entries=134,
        numbered_gatha_rows=pv3['gatha_rows'],prose_rows=pv3['prose_rows'],range_receipts=pv3['range_receipts'],
        editorial_labels_excluded=pv3['editorial_labels_excluded'],recitation_markers_excluded=pv3['recitation_markers_excluded'])
    pv4=index['petavatthu_maha']
    by_book['pv-4'].update(scope='Mahāvagga: BJT numbered verses 526–823, sixteen poems. Each numbered Pāli row has one Sinhala paragraph. Excludes the recitation cue, chapter tally and book colophon.',
        suttas=len(pv4['suttas']),segments=len(pv4['segments']),book_groups=1,numbered_pali_entries=298,
        numbered_gatha_rows=pv4['gatha_rows'],prose_rows=pv4['prose_rows'],range_receipts=pv4['range_receipts'],
        editorial_labels_excluded=pv4['editorial_labels_excluded'],recitation_markers_excluded=pv4['recitation_markers_excluded'])
    by_book['jat-3'].update(scope='BJT Jātakapāli Tikanipāta only, pages 61–79: 50 trailing story headings in five vaggas, 150 numbered stanzas 358–507, all exact 1:1 bilingual pairs. Six unnumbered recitation summaries excluded; no commentary or cross-edition identity.')
    by_book['jat-4'].update(scope='BJT Jātakapāli Catukkanipāta only, pages 80–101: 50 trailing story headings in five vaggas, 200 numbered stanzas 508–707, all exact 1:1 bilingual pairs. Native punctuation exception at 90-3 preserved. Six unnumbered summaries excluded; no commentary or cross-edition identity.')
    by_book['jat-21'].update(scope='BJT Jātakapāli Asītinipāta stories 1–3 only, kn-jat-18 volume III native pages 52:0 through 80:5, three matched openings and closures, 289 contiguous numbered stanzas 3825–4113. Printed Sinhala number 3941 missing period preserved. Kuṇāla and Mahāsutasoma are covered by the separate closing pack; no commentary or cross-edition identity.')
    by_book['jat-21-closing'].update(scope='BJT Asītinipāta closing stories 4–5 from 80:6 to 111:2: 206 numbered stanzas 4114–4319 and 21 paired unnumbered prose fragments. Stable local prefix jat210 distinguishes this physical shard, not a separate nipāta. Prose IDs are coordinate-derived, not native verse numbers. Final chapter colophon and unnumbered summary excluded; story-speaker claims are not universal doctrine. No commentary identity.')
    by_book['jat-22'].update(scope='BJT Mahānipāta Mūgapakkha story 1 only: chapter and opening headings 0:5–0:6; paired numbered stanzas 4320–4441 from 0:7 to 10:10. Closing marker 10:11 excluded. Native paired rows, not commentary identity or universal narrative claims. Later stories are not indexed.')
    by_book['mnd-7'].update(scope='Mahāniddesa Tissametteyyasuttaniddesa chapter 7 only, kn-mn-6 pages 14–29; 58 exact paired rows, 10 root verses and 48 exposition rows; ten abbreviated reprises and nine attribution markers excluded. Chapter 8 excluded.')
    by_book['mnd-8'].update(scope='Mahāniddesa Pasūrasuttaniddesa chapter 8 only, kn-mn-6 pages 29–43; 60 exact paired rows, 11 root verses and 49 exposition rows; eleven abbreviated reprises, eleven attribution markers and one abbreviated cross-reference excluded. Chapter 9 excluded.')
    by_book['mnd-9'].update(scope='Mahāniddesa Māgaṇḍiyasuttaniddesa chapter 9 only, kn-mn-6 pages 43–61; 77 exact paired rows: 13 root verses, 3 fully paired quoted verses and 61 exposition rows; 14 abbreviated recitations and 12 attribution markers excluded. Chapter 10 excluded.')
    for pack_id, key, pages, roles in [
        ('nc-6','culaniddesa_upasiva','13–23','47 exact receipts, eight root verses, one quoted verse and 38 exposition rows'),
        ('nc-7','culaniddesa_nanda','24–35','58 exact receipts, seven root verse receipts including one two-Pāli-row/one-Sinhala range, four quoted verses and 47 exposition rows; combined native section 7-5,6 is one local section'),
        ('nc-8','culaniddesa_hemaka','36–41','24 exact receipts, four root verses and 20 exposition rows'),
        ('nc-9','culaniddesa_todeyya','42–46','22 exact receipts, four root verses and 18 exposition rows'),
        ('nc-10','culaniddesa_kappa','47–53','27 exact paired receipts, four root verses, 22 exposition rows and one cited prose'),
        ('nc-11','culaniddesa_jatukanni','54–60','30 exact paired receipts, five roots, 23 exposition rows, one quoted verse and one embedded quote/prose exposition'),
        ('nc-12','culaniddesa_bhadravudha','61–66','23 exact paired receipts, four roots, 18 expositions and one quoted verse'),
        ('nc-13','culaniddesa_udaya','67–76','50 exact paired receipts, seven roots, 38 exposition rows and five quoted verses'),
        ('nc-16','culaniddesa_pingiya','102–108','27 exact receipts, four roots; 0 explicitly aligned native ranges'),
        ('nc-15','culaniddesa_mogharaja','86–101','53 exact receipts, four roots; 3 explicitly aligned native ranges'),
        ('nc-14','culaniddesa_posala','77–85','32 exact receipts, four roots; 0 explicitly aligned native ranges')]:
        by_book[pack_id].update(scope=f'Pinned kn-nc-5 native pages {pages}; {roles}. Native title, closing, attribution and repeated recitation rows excluded; following heading authenticated. Local IDs are navigation identifiers, not independent discourses.',suttas=len(index[key]['suttas']),segments=len(index[key]['segments']),range_receipts=index[key]['range_receipts'])
    by_book['nc-5'].update(scope='Dhotakasuttaniddesa, pinned kn-nc-5 pages 0–12; 59 exact paired native receipts, eight root verses, 3 quoted verses, 48 exposition rows. Eight reprises and eight speaker markers excluded; closing statement retained and next chapter heading fingerprinted.')
    by_book['nc-4'].update(scope='Mettagūsuttaniddesa exposition; pinned kn-nc pages 66–95 through printed closing and end of volume, 123 paired native receipts: 12 root verses, 15 quoted verses and 96 exposition rows; 12 recitations and 12 speaker markers excluded; paired concluding statement retained.')
    by_book['nc-3'].update(scope='Puṇṇakasuttaniddesa exposition; pinned kn-nc pages 50–65, 55 paired native receipts: six root verses, one quoted verse and 48 exposition paragraphs; six recitations and six speaker markers excluded; next chapter heading authenticated.')
    by_book['nc-2'].update(scope='Tissametteyyasuttaniddesa exposition; pinned kn-nc pages 44–49, three root verses and twenty exposition receipts including one two-row range; abbreviated recitations and speaker markers excluded; following chapter boundary pinned.')
    by_book['nc-1'].update(scope='Ajitasuttaniddesa exposition, distinct from the opening recension; pinned kn-nc pages 26–43, eight root verses, three cited verses and 66 exposition paragraphs. Eight abbreviated repeated recitations and eight speaker markers excluded; following chapter boundary pinned.')
    by_book['nc'].update(scope='Cūḷaniddesa Pārāyana opening recension only, pinned kn-nc native pages 0–25; 170 exact receipts across 19 sections, five printed multirow ranges. The subsequent Ajita exposition begins at page 26 and is outside this opening-recension pack. The repeated Pārāyana text is a separate native attestation, not an independent doctrine.')
    by_book['mnd-16'].update(scope='Mahāniddesa Sāriputtasuttaniddesa chapter 16 only, kn-mn-14 native pages 80–132 from 80:8 through 132:0; 211 exact paired receipts: 21 root verses, 32 cited verses, 6 cited prose and 152 exposition rows; 20 abbreviated reprises, one full duplicated recitation, and 38 introductory/attribution/restatement markers excluded. Native closing chapter and book colophons authenticated.')
    by_book['mnd-15'].update(scope='Mahāniddesa Attadaṇḍasuttaniddesa chapter 15 only, kn-mn-14 native pages 46–80 through 80:0; 154 paired receipts: 20 root verses, 32 cited verses, 2 prose rows containing attributed quotes and 100 exposition. 20 abbreviated reprises and 27 attribution/restatement markers excluded. Later chapters excluded.')
    by_book['mnd-14'].update(scope='Mahāniddesa Tuvaṭakasuttaniddesa chapter 14 only, kn-mn-14 native pages 0–45; 187 exact paired receipts: 20 root verses, 12 cited verses, 3 cited prose and 152 exposition. 20 abbreviated reprises and 29 introductory/attribution/restatement markers excluded. Later chapters excluded.')
    by_book['mnd-13'].update(scope='Mahāniddesa Mahāviyūhasuttaniddesa chapter 13, kn-mn-6 pages 127–151; 119 exact paired rows: 20 root verses, 9 cited verses and 90 exposition rows; 20 abbreviated recitations and 21 attribution markers excluded.')
    by_book['mnd-12'].update(scope='Mahāniddesa Cūḷaviyūhasuttaniddesa chapter 12 only, kn-mn-6 pages 113–127; 82 exact paired rows: 17 root verses and 65 exposition rows; 17 abbreviated recitations and 17 attribution markers excluded. Chapter 13 excluded.')
    by_book['mnd-11'].update(scope='Mahāniddesa Kalahavivādasuttaniddesa chapter 11 only, kn-mn-6 pages 91–113; 91 exact paired rows: 16 root verses, 1 fully paired quoted verse and 74 exposition rows; 16 abbreviated recitations and 16 attribution markers excluded. Chapter 12 excluded.')
    by_book['mnd-10'].update(scope='Mahāniddesa Purābhedasuttaniddesa chapter 10 only, kn-mn-6 pages 61–91; 105 exact paired rows: 14 root verses, 6 fully paired quoted verses and 85 exposition rows; 14 abbreviated recitations and 14 attribution markers excluded. Chapter 11 excluded.')
    by_book['mnd-6'].update(scope='Mahāniddesa Jarāsuttaniddesa chapter 6 only, kn-mn-6 native pages 0–14 through 14:5 closure, ten sections, 80 exact substantive pairs (10 root verses,21 quoted verses,3 attributed prose,46 exposition). Ten abbreviated reprises, eleven attribution markers and two unindented restatements excluded, one with empty Sinhala. Two paired substantive conclusions retained. No later chapters, fabricated ranges or CST IDs.')
    by_book['mnd-5'].update(scope='Mahāniddesa Paramaṭṭhakasuttaniddesa chapter 5 only: kn-mn native pages 69–79 through closing marker, eight sections, 40 exact substantive bilingual rows (8 root verses, 32 exposition); eight abbreviated reprises and eight attribution markers excluded. No synthetic expansion.')
    by_book['mnd-4'].update(scope='Mahāniddesa Suddhaṭṭhakasuttaniddesa chapter 4 only: native kn-mn pages 57–69 through row 3, eight exposition sections, 59 exact substantive bilingual rows. Root verses, quoted verses, attributed prose and exposition separated. Eight abbreviated reprises and eight attribution markers excluded; no synthetic expansion.')
    by_book['mnd-3'].update(scope='Mahāniddesa Duṭṭhaṭṭhakasuttaniddesa chapter 3 only: native kn-mn pages 42–56, eight numbered exposition sections, 45 exact substantive bilingual receipts, no synthetic ranges. Eight abbreviated reprises, eight attribution transitions and one repeated lemma excluded; root verses, quoted verse and exposition separated. Native abbreviated prose remains exact.')
    by_book['mnd-2'].update(scope='Mahāniddesa Guhaṭṭhakasuttaniddesa chapter 2 only: native kn-mn pages 15–42, eight numbered exposition sections, 114 substantive bilingual receipts including one genuine 2:1 range. Eight abbreviated reprises and 16 attribution markers excluded; root verses, quotations and exposition separated.')
    by_book['mnd'].update(scope='Mahāniddesa Kāmasuttaniddesa chapter 1 only: native kn-mn pages 0–14, six numbered exposition sections, 69 exact substantive bilingual receipts including three shared Sinhala ranges. Six abbreviated recitations and ten attribution transitions excluded; exact native abridgements in substantive prose retained. Root, quoted verse and canonical exposition are separately labelled; no fabricated CST IDs.')
    by_book['jat-22-10'].update(scope='BJT Mahānipāta Vessantara story 10 only: pinned kn-jat-22-10 pages 0–66; 793 present numbered Pāli stanzas 6112–6905, 781 exact bilingual receipts with 12 shared Sinhala ranges; both native lanes jump from 6791 to 6793, so no 6792 receipt is fabricated. 13 paired structural markers excluded; source spacing and abbreviated range 6261–62 preserved. Local prefix jat228 identifies physical shard.')
    by_book['jat-22-9'].update(scope='BJT Mahānipāta Ummagga story 9 only: kn-jat-22-6 heading 73:0 and closure 102:11; 313 consecutive native Pāli stanzas 5799–6111, 310 exact bilingual receipts including three shared Sinhala ranges 5826–5827, 6082–6083 and 6091–6092; 14 paired structural markers excluded. Native 5848 spacing retained. Local prefix jat227 identifies the physical shard.')
    by_book['jat-22-8'].update(scope='BJT Mahānipāta Vidhura story 8 only: kn-jat-22-6 heading 39:0 and closure 72:8; 323 consecutive native numbered Pāli stanzas 5476–5798, 321 exact bilingual receipts including two shared Sinhala ranges 5516–5517 and 5543–5544; nine paired internal headings excluded. Local prefix jat226 identifies the physical shard.')
    by_book['jat-22-7'].update(scope='BJT Mahānipāta Mahānāradakassapa story 7 only: kn-jat-22-6 heading 20:7 and closure 38:8; 193 consecutive numbered Pāli stanzas 5283–5475, 191 exact bilingual receipts including two paired Sinhala translation ranges 5285–5286 and 5448–5449. Local prefix jat225 identifies the physical shard; rejected views in narrative speeches are not endorsed doctrine.')
    by_book['jat-22-6'].update(scope='BJT Mahānipāta Bhūridatta story 6 only: kn-jat-22-6 heading 0:0 and closure 20:6; 199 consecutive numbered Pāli stanzas 5084–5282 from 0:1 to 20:5, exactly paired Sinhala rows, six internal headings and two Sinhala-only editorial cues excluded. Local prefix jat224 identifies the physical shard; narrative speeches are not universally endorsed doctrine.')
    by_book['jat-22-5'].update(scope='BJT Mahānipāta Khaṇḍahāla story 5 only: heading 57:0; 170 consecutive numbered Pāli stanzas 4914–5083 from 57:1 to 72:9, exact paired Sinhala rows with no ranges; closure 72:10 excluded. Local prefix jat223 identifies physical shard. Rejected sacrifice claims are narrative speech, not doctrine; no commentary identity.')
    by_book['jat-22-4'].update(scope='BJT Mahānipāta Nimī story 4 only: heading 38:7, numbered Pāli stanzas 4743–4913 from 38:8 to 56:6; 165 exact bilingual receipts including six genuine two-Pāli-to-one-Sinhala ranges, two matched internal structural markers excluded. Closure 56:7 excluded. Native story scope, not commentary identity or universal narrative claims. Local prefix jat222 distinguishes physical shard.')
    by_book['jat-22-3'].update(scope='BJT Mahānipāta Sāma story 3 only: heading 27:0, consecutive numbered Pāli stanzas 4618–4742 from 27:1 to 38:5; 125 exact 1:1 bilingual receipts, printed Sinhala 4632 missing period at 28:5 preserved. Closure 38:6 excluded. Local prefix jat221 distinguishes physical shard, not another nipāta. Narrative claims scoped; later stories not indexed.')
    by_book['jat-22-2'].update(scope='BJT Mahānipāta Mahājanaka story 2 only: heading 11:0, consecutive numbered Pāli stanzas 4442–4617 from 11:1 to 26:7. 151 exact bilingual receipts include 25 explicit two-Pāli-to-one-Sinhala ranges; 4449 preserves its printed Sinhala missing space at 11:8. Closure 26:8 excluded. Local prefix jat220 distinguishes physical shard, not another nipāta. Narrative claims scoped; later stories not indexed.')
    by_book['jat-20'].update(scope='BJT Jātakapāli Sattatinipāta only, kn-jat-18 volume III pages 34–51, two matched opening headings and closing colophons, 184 continuous native numbered stanzas 3641–3824, each exact bilingual receipt; excludes unnumbered recapitulation and adjacent chapters.')
    by_book['jat-19'].update(scope='BJT Jātakapāli Saṭṭhinipāta only, kn-jat-18 volume III pages 21–33, two matched opening headings and closing colophons, 133 continuous native numbered stanzas 3508–3640, each exact bilingual receipt; excludes unnumbered recapitulation and following chapter.')
    by_book['jat-18'].update(scope='BJT Jātakapāli Paññāsanipāta only, kn-jat-18 volume III pages 0–20, three matched opening headings and closing colophons, 182 continuous native numbered stanzas 3326–3507, each exact bilingual receipt; excludes unnumbered recapitulation and following chapter.')
    by_book['jat-17'].update(scope='BJT Jātakapāli Cattāḷīsanipāta only, kn-jat-15 volume II pages 82–107, five opening headings and closures, 245 native numbered stanzas 3081–3325, each exact bilingual receipt; excludes unnumbered recapitulation.')
    by_book['jat-16'].update(scope='BJT Jātakapāli Tiṃsatinipāta only, kn-jat-15 volume II pages 43–81, ten opening headings and closures, 368 native numbered stanzas 2713–3080, each exact bilingual receipt; excludes unnumbered recapitulation.')
    by_book['jat-15'].update(scope='BJT Jātakapāli Vīsatinipāta only, kn-jat-15 volume II pages 0–42, fourteen opening headings and closures, 385 native numbered stanzas 2328–2712, 384 exact bilingual receipts including unsplit 2578–2579. Previous pinned volume ends at 2218; numbering discontinuity 2219–2327 is not filled or interpreted as lost text. One recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-14'].update(scope='BJT Jātakapāli Pakiṇṇakanipāta only, kn-jat-11 pages 44–73: thirteen trailing story headings, 286 native stanzas 1933–2218, 285 exact bilingual receipts, including one unsplit Sinhala range 2155–2156; native missing punctuation at 2082 retained. One recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-13'].update(scope='BJT Jātakapāli Terasakanipāta only, kn-jat-11 pages 27–43: ten trailing story headings, 151 native numbered 1:1 stanzas 1782–1932; one recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-12'].update(scope='BJT Jātakapāli Dvādasakanipāta only, kn-jat-11 pages 12–26: ten trailing story headings, 132 native numbered 1:1 stanzas 1650–1781; Sinhala number 1703 missing space preserved verbatim, one recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-11'].update(scope='BJT Jātakapāli Ekādasakanipāta only, kn-jat-11 pages 0–11: nine trailing story headings, 118 native numbered 1:1 stanzas 1532–1649; two Sinhala number delimiter exceptions preserved verbatim, one recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-10'].update(scope='BJT Jātakapāli Dasakanipāta only, kn-jat-5 pages 71–90: sixteen trailing story headings under the native nipāta heading; 177 native numbered 1:1 stanzas 1355–1531; one recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-9'].update(scope='BJT Jātakapāli Navakanipāta only, kn-jat-5 pages 59–70: twelve trailing story headings, one trailing vagga; 113 native numbered 1:1 stanzas 1242–1354; one recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-8'].update(scope='BJT Jātakapāli Aṭṭhakanipāta only, kn-jat-5 pages 48–58: ten trailing story headings, one trailing vagga; 95 native numbered 1:1 stanzas 1147–1241; one recitation excluded. No commentary or cross-edition identity.')
    by_book['jat-7'].update(scope='BJT Jātakapāli Sattanipāta only, kn-jat-5 pages 29–47: 21 trailing story headings, two vaggas of 10 and 11 stories; 159 native numbered stanzas 988–1146, exact 1:1 pairs; variable stanza counts and three recitations excluded. No commentary or cross-edition identity.')
    by_book['jat-6'].update(scope='BJT Jātakapāli Chakkanipāta only, kn-jat-5 pages 14–28: 20 trailing story headings, two vaggas, 140 native numbered stanzas 848–987, exact 1:1 pairs; variable stanza counts, three recitations excluded. No commentary or cross-edition identity.')
    by_book['jat-5'].update(scope='BJT Jātakapāli Pañcakanipāta only, kn-jat-5 pages 0–13: 25 trailing story headings in three vaggas, 140 numbered stanzas 708–847, all exact 1:1 bilingual pairs. Variable native stanza counts retained; three unnumbered recitations excluded. No commentary or cross-edition identity.')
    by_book['jat-2'].update(scope='BJT Jātakapāli Dukanipāta only, pages 30–60: 100 stories, 207 numbered stanzas, 206 exact aligned receipts including the shared Sinhala translation 249–250; no commentary or cross-edition identity.')
    by_book['jat'].update(scope='BJT Jātakapāli Ekakanipāta only: 150 numbered stanzas and their trailing story headings across 15 vaggas, pages 0–29; exact paired translations, no commentary narrative or cross-edition story-number equivalence.')
    by_book['cp'].update(scope='Cariyāpiṭaka: 35 numbered narratives in three source vaggas; 350 exact bilingual passages, including five shared Sinhala ranges. Numbering jumps 162→167 and 267→271 are recorded as they appear; no synthetic segments. Colophons and recitation summaries are excluded. Sinhala 372 has no Pāli partner in the pinned digital edition.') 
    bv_closing=index['buddhavamsa_closing']
    by_book['bv-closing'].update(scope='BJT Buddhavaṃsa closing sections: Gotama (24), Miscellany (18), Relic Distribution (13). Source-array pages 116–122; 55 exact one-to-one pairs. Headings, section closings and book colophon excluded.',
        suttas=len(bv_closing['suttas']),segments=len(bv_closing['segments']),book_groups=len(bv_closing['chapters']),numbered_pali_entries=55,range_receipts=0)
    bv_eighth=index['buddhavamsa_twenty_two_to_twenty_four']
    by_book['bv-22-24'].update(scope='BJT Buddhavaṃsa chapters 22–24: Kakusandha, Koṇāgamana and Kassapa. Source-array pages 103–115 contain 131 numbered Pāli rows with 131 exact 1:1 Sinhala translations; headings and closings excluded.',
        suttas=len(bv_eighth['suttas']),segments=len(bv_eighth['segments']),book_groups=len(bv_eighth['chapters']),numbered_pali_entries=131,range_receipts=0)
    bv_seventh=index['buddhavamsa_nineteen_to_twenty_one']
    by_book['bv-19-21'].update(scope='BJT Buddhavaṃsa chapters 19–21: Vipassī, Sikhī and Vessabhū. Source-array pages 91–102 contain 123 numbered Pāli rows with 123 exact one-to-one Sinhala translations. Headings and closing markers are excluded.',
        suttas=len(bv_seventh['suttas']),segments=len(bv_seventh['segments']),book_groups=len(bv_seventh['chapters']),numbered_pali_entries=123,range_receipts=0)
    bv_sixth=index['buddhavamsa_sixteen_to_eighteen']
    by_book['bv-16-18'].update(scope='BJT Buddhavaṃsa chapters 16–18: Siddhattha, Tissa and Phussa. Pages 81–90 have 113 numbered Pāli verses and 112 exact bilingual receipts. Tissa 1–2 share one complete Sinhala paragraph. Headings and closing markers are excluded.',
        suttas=len(bv_sixth['suttas']),segments=len(bv_sixth['segments']),book_groups=len(bv_sixth['chapters']),numbered_pali_entries=113,range_receipts=1)
    bv_fifth=index['buddhavamsa_thirteen_to_fifteen']
    by_book['bv-13-15'].update(scope='BJT Buddhavaṃsa chapters 13–15: Piyadassī, Atthadassī and Dhammadassī. All 114 numbered rows in source-array pages 72–80 have a 1:1 Sinhala translation. Headings and closing markers are excluded.',
        suttas=len(bv_fifth['suttas']),segments=len(bv_fifth['segments']),book_groups=len(bv_fifth['chapters']),numbered_pali_entries=114,range_receipts=0)
    bv_fourth=index['buddhavamsa_ten_to_twelve']
    by_book['bv-10-12'].update(scope='BJT Buddhavaṃsa chapters 10–12: Padumuttara, Sumedha and Sujāta. All 134 numbered rows in source-array pages 60–71 have a 1:1 Sinhala translation. Headings and closing markers are excluded.',
        suttas=len(bv_fourth['suttas']),segments=len(bv_fourth['segments']),book_groups=len(bv_fourth['chapters']),numbered_pali_entries=134,range_receipts=0)
    bv_third=index['buddhavamsa_seven_to_nine']
    by_book['bv-7-9'].update(scope='BJT Buddhavaṃsa chapters 7–9: Anomadassī, Paduma and Nārada. All 127 numbered rows in source-array pages 49–59 have a 1:1 Sinhala translation. Headings and closing markers are excluded.',
        suttas=len(bv_third['suttas']),segments=len(bv_third['segments']),book_groups=len(bv_third['chapters']),numbered_pali_entries=127,range_receipts=0)
    bv_second=index['buddhavamsa_four_to_six']
    by_book['bv-4-6'].update(scope='BJT Buddhavaṃsa chapters 4–6: Sumana, Revata and Sobhita. All 128 numbered rows in pages 37–48 have a 1:1 Sinhala translation. Headings and closing markers are not receipts; narrative claims are not treated as historical findings.',
        suttas=len(bv_second['suttas']),segments=len(bv_second['segments']),book_groups=len(bv_second['chapters']),numbered_pali_entries=128,range_receipts=0)
    bv_first=index['buddhavamsa_first_three']
    by_book['bv-1-3'].update(scope='BJT Buddhavaṃsa numbered chapters 1–3, native pages 26–36; historical identities are not inferred. Dīpaṅkara 23–24 share one Sinhala passage. Parallel formulations stay at their own native anchors.',
        suttas=len(bv_first['suttas']),segments=len(bv_first['segments']),book_groups=len(bv_first['chapters']),numbered_pali_entries=117,range_receipts=1)
    bv=index['buddhavamsa_opening']
    by_book['bv'].update(scope='Buddhavaṃsa opening only: Ratanacaṅkamanakaṇḍa 1–81 and Sumedhakathā 1–187, native pages 0–25. Sumedha 4–5 share one exact Sinhala passage; an unpaired Sinhala note is excluded. Later chapters not indexed.',
        suttas=len(bv['suttas']),segments=len(bv['segments']),book_groups=len(bv['chapters']),numbered_pali_entries=268,range_receipts=1,editorial_labels_excluded=1)
    khp=index['khuddakapatha']
    by_book['khp'].update(scope='Complete Khuddakapāṭha; nine texts in their native BJT order.',
        suttas=len(khp['suttas']),segments=len(khp['segments']),book_groups=len(khp['chapters']),
        numbered_gatha_rows=khp['gatha_rows'],prose_rows=khp['prose_rows'],range_receipts=khp['range_receipts'],
        editorial_labels_excluded=khp['editorial_labels_excluded'],
        documented_crosswalk_rows=khp['documented_crosswalk_rows'],native_heading_fallbacks=khp['native_heading_fallbacks'])
    concepts={n['id'] for n in nodes if n['type'] in {'Concept','Person','Place','Event'}}
    memberships={k:set() for k in concepts}
    for e in ok:
        for key in ('source_id','target_id'):
            if e[key] in memberships:
                memberships[e[key]].add(metadata[e['sutta_ref']]['collection'])
    base={'dhp','ud','iti'}
    report['three_collection_bridge_ids']=sorted(k for k,m in memberships.items() if base<=m)
    report['three_collection_bridge_count']=len(report['three_collection_bridge_ids'])
    report['all_collection_bridge_ids']=sorted(k for k,m in memberships.items() if m==set(COLLECTIONS))
    report['all_collection_bridge_count']=len(report['all_collection_bridge_ids'])
    books={k:v.get('canonical_book',k) for k,v in COLLECTIONS.items()}
    book_memberships={k:{books[x] for x in m} for k,m in memberships.items()}
    report['canonical_text_count']=len(set(books.values()))
    report['cross_text_bridge_count']=sum(len(m)>1 for m in book_memberships.values())
    report['all_canonical_text_bridge_count']=sum(m==set(books.values()) for m in book_memberships.values())
    report['collections']=by_book
    report['matched_target_probe']=common_probe_telemetry(index)
    report['telemetry_notes']={
        'common_candidate':'A vetted Pāli or Sinhala side match under the canonical inventory or a preserved book-specific rule. A verified mention requires both, with exact pinned receipts.',
        'legacy_only':'Historical Dhammapada discovery hints are retained separately and do not enter the common-candidate totals.',
        'denominator':f'Eligible paired records × enabled lexical targets; all {len(CANONICAL_TERMS)} canonical targets are scanned in every pack; legacy extras and verse/segment granularity can differ.',
        'matched_target_probe':'This separate probe uses identical lexical targets and matcher across books; its sample units differ and its hits do not authorize graph links.',
        'interpretation':'Verification yield is not measured precision or recall: there is no exhaustively labelled benchmark.',
    }
    report['node_tiers']=dict(sorted(Counter(n['node_tier'] for n in nodes if 'node_tier' in n).items()))
    canonical=report['node_tiers'].get('canonical',0)
    contextual=report['node_tiers'].get('contextual_phrase',0)
    report['ontology_balance']=dict(canonical=canonical,contextual_phrase=contextual,
        canonical_to_contextual_ratio=round(canonical/contextual,6) if contextual else None,
        warning='Contextual phrases outnumber canonical entities; review label scope without changing evidence to meet a quota.' if contextual>canonical else None)
    # Count-only, explicit per-headword attestation and quarantine coverage.
    # Zero counts remain visible rather than implying every headword occurs in every pack.
    coverage={term:{'verified_mentions':0,'quarantined_mentions':0,
                    'by_collection':{book:{'verified':0,'quarantined':0} for book in COLLECTIONS}}
              for term in EXACT_FORMS}
    for status,edges in (('verified',ok),('quarantined',review)):
        for edge in edges:
            term=edge['target_id']
            if edge['relation_type']!='mentions' or term not in coverage:
                continue
            entry=coverage[term]
            entry[status+'_mentions']+=1
            entry['by_collection'][metadata[edge['sutta_ref']]['collection']][status]+=1
    report['ontology_headword_coverage']=dict(
        scope='Exact lexical candidate attestation only, not doctrinal identity or exhaustive recall.',
        targets=coverage)
    report['semantic_edges_with_editorial_conditions']=sum('editorial_conditions' in e for e in ok)
    approved_claims={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']) for e in ok}
    if not EDITORIAL_CONDITIONS.keys() <= approved_claims:
        raise ValueError('Orphaned editorial conditions: every condition must attach to a verified claim')
    report['total_exact_receipts']=len(approved_metadata)
    all_receipts=receipt_index(index)
    report['contextual_epithets_verified']=[{k:e[k] for k in ('sutta_ref','target_id')}
       for e in ok if e['relation_type']=='mentions' and contextual_epithet(all_receipts[e['sutta_ref']],e['target_id'])]
    report['research_context']=build_context(ok,review,nodes,metadata,COLLECTIONS,PIN,INPUTS)
    report['integrity_audit']=audit_verified_graph(verified_graph,report['research_context'],nodes)
    if report['integrity_audit']['status']!='passed':
        raise ValueError(f"Verified export integrity audit failed: {report['integrity_audit']}")
    dump(GRAPH/'nodes.json',nodes)
    dump(GRAPH/'edges.json',ok)
    dump(GRAPH/'needs_review.json',review)
    dump(GRAPH/'verified_graph.json',verified_graph)
    dump(GRAPH/'verification_report.json',report)
    print(json.dumps(report,ensure_ascii=False,indent=2))

