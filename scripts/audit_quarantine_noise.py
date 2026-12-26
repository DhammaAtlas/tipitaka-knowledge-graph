"""Read-only triage: hints only for already quarantined, one-sided lexical candidates.
Never edits graph/quarantine, never promotes, never changes a matcher.
Run with --root for another exact built checkout.
"""
import argparse
import collections
import hashlib
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
from extract_graph import mention_sides
from packs import PACKS
from lexicon import tokens
RULES = {
    'sacca': ('ඇත්තේ','ඇත්තී','ඇත්තාහු','ඇත්තා','ඇත්තෝ','ඇත්තාහ','ඇත්තෙම්','ඇත්තිය','ඇත්තෙක්','ඇත්තෙමි','ඇත්තෙකැ'),
    'dana': ('දන්නා','දන්නේ','දන්නෙහි','දන්නාහු','දන්නහු','දන්නේය','දන්නෝ','දන්වා','දාන්ත'),
    'magga': ('මගේ','මඟුල්'),
    'sukha': ('සුවඳ','සුවච'),
    'punna': ('පින්වත්','පින්වත'),
    'citta': ('සිත්කලු',),
}
FILES=['graph/verified_graph.json','graph/verification_report.json','graph/needs_review.json','data/processed/verses.json']
def sha(root=ROOT):
    return {f:hashlib.sha256((root/f).read_bytes()).hexdigest() for f in FILES}
def classify(row,adapter,key,status,reason):
    if status != 'needs_review' or reason != 'bilingual_mention_not_matched' or key not in RULES:
        return None
    if mention_sides(adapter,row,key) != (False,True):
        return None
    words=tokens(row['sinhala'])
    if not any(t.startswith(RULES[key]) for t in words):
        return None
    # If an unmasked Sinhala lexical match remains, do not imply noise.
    # Keep separator token to avoid forming a false adjacent phrase across the removed word.
    masked={**row,'sinhala':' '.join('ඬඬඬඬ' if t.startswith(RULES[key]) else t for t in words)}
    if mention_sides(adapter,masked,key)[1]:
        return 'mixed_possible_prefix_overlap'
    return 'possible_prefix_overlap_only'
def audit(root=ROOT):
    before=sha(root)
    idx=json.loads((root/FILES[3]).read_text())
    rows={r['id']:(p,r) for p in PACKS for r in (idx if p.index_key is None else idx[p.index_key])[p.record_key]}
    review=json.loads((root/FILES[2]).read_text())
    counts=collections.Counter(); refs=[]
    for e in review:
        if e['relation_type'] != 'mentions':
            continue
        key=e['target_id']; ref=e['sutta_ref']; p,row=rows[ref]
        hint=classify(row,p.adapter,key,e['status'],e['review_reason'])
        if hint:
            counts[(key,hint)] += 1
            refs.append({'ref':ref,'target':key,'hint':hint,'receipt_sha256':hashlib.sha256((row['pali']+'\0'+row['sinhala']).encode()).hexdigest()})
    assert sha(root)==before
    return {'scope':'Triage only; candidates remain quarantined; mixed and sole prefix hints require human/contextual review. No verified or quarantined data changed.','source_file_hashes':before,'counts':[{'target':k,'hint':h,'count':n} for (k,h),n in sorted(counts.items())],'rows':refs}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=ROOT,help='An exact built checkout')
    args=parser.parse_args()
    print(json.dumps(audit(args.root.resolve()),ensure_ascii=False,indent=2))

if __name__=='__main__':
    main()
