"""Verse-scoped bilingual readings; allowlist is not inferred from term co-occurrence."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]
def lines(path):
    return (ROOT / 'graph' / path).read_text(encoding='utf-8').splitlines()

def fingerprint(row):
    values=[row['pali'],row['sinhala']]
    return sha256(json.dumps(values,ensure_ascii=False,separators=(',',':')).encode('utf-8')).hexdigest()

def _rules():
    rules={}
    for line in lines('semantic_rules_v3.tsv'):
        num,source,target,rel,scope,digest=line.split('\t')
        key=(f'dhp{int(num)}',source,target,rel)
        if key in rules or not scope or len(digest)!=64 or source==target:
            raise ValueError(f'Invalid semantic allowlist row {key}')
        rules[key]=(scope,digest)
    return rules

V3=_rules()
BY_VERSE={}
for key in V3:
    BY_VERSE.setdefault(key[0],[]).append(key)
LABELS_V3={k:(si,pa) for k,si,pa in (line.split('\t') for line in lines('semantic_labels_v3.tsv'))}
def summary(edges):
    semantic=[e for e in edges if e['relation_type'] not in {'mentions','part_of'}]
    return dict(edges_with_receipts=len(semantic),
                distinct_directed_triples=len({(e['source_id'],e['relation_type'],e['target_id']) for e in semantic}),
                distinct_supporting_verses=len({e['sutta_ref'] for e in semantic}),
                relations=dict(Counter(e['relation_type'] for e in semantic)))
