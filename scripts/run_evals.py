#!/usr/bin/env python3
"""Run the checked-in golden suite against a real local or remote MCP server.

The source of truth is a fresh verified graph plus pinned BJT inputs. No judge
model is used, and the machine-readable summary never copies source quotations.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit

from ingest_bjt import build_corpus, receipt_index, record_metadata
from source_ranges import OPTIONAL_FIELDS, source_anchors

ROOT = Path(__file__).resolve().parents[1]
TOOLS = {'search_concepts', 'get_verse_receipt', 'find_sutta_path', 'compare_concept_across_texts'}


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def ref_tuple(hop):
    return (hop['source_id'], hop['relation_type'], hop['target_id'], hop['receipt']['ref'])


class GroundingOracle:
    """Use the pinned corpus for text/anchors and the verified graph for claims."""
    def __init__(self, graph, remote):
        self.remote = remote
        corpus = build_corpus()
        self.rows = receipt_index(corpus)
        self.metadata = record_metadata(corpus)
        self.graph = graph
        self.collections = set(graph['collections'])
        self.indexed = set(graph['anchors'])
        self.edges = {}
        self.hubs = defaultdict(lambda: defaultdict(list))
        self.nodes = {n['id']: n for n in graph['nodes']}
        for e in graph['edges']:
            check(e['status'] == 'verified', 'Graph contains an unverified edge')
            ref, src, dst = (e[k] for k in ('sutta_ref', 'source_id', 'target_id'))
            check(ref in self.indexed and ref in self.rows, 'Graph edge has no source record')
            check((e['evidence_quote_pali'], e['evidence_quote_sinhala']) ==
                  (self.rows[ref]['pali'], self.rows[ref]['sinhala']), 'Graph edge does not match the pinned bilingual source')
            self.edges[(src, e['relation_type'], dst, ref)] = e
            for node in {src, dst}:
                self.hubs[node][self.metadata[ref]['collection']].append(e)

    def receipt(self, result, scope, require_pair=False):
        ref = result.get('ref')
        check(ref in self.indexed and ref in self.rows and ref in self.metadata, 'Receipt has an unknown or unverified citation ID')
        meta = self.metadata[ref]
        check(not scope or meta['collection'] == scope, 'Receipt leaked outside the requested collection')
        check(result.get('collection', meta['collection']) == meta['collection'], 'Receipt has the wrong collection')
        check(result.get('sutta_id', meta['sutta_id']) == meta['sutta_id'], 'Receipt points at the wrong sutta')
        anchor = meta['bjt_anchor']
        check(self.graph['anchors'][ref] == anchor, 'Graph anchor does not match the pinned source')
        language_anchors=source_anchors(meta)
        check(result.get('source_pali') == 'https://tipitaka.lk/' + language_anchors['pali'] + '/pali', 'Wrong exact Pāli source URL')
        check(result.get('source_sinhala') == 'https://tipitaka.lk/' + language_anchors['sinhala'] + '/sinh', 'Wrong exact Sinhala source URL')
        check(all((k in result)==(k in meta) and result.get(k)==meta.get(k) for k in OPTIONAL_FIELDS),
              'Missing or altered multirow receipt metadata')
        if self.remote:
            check('pali' not in result and 'sinhala' not in result, 'Remote reply exposed local-only source text')
        elif require_pair or 'pali' in result or 'sinhala' in result:
            check(result.get('pali') == self.rows[ref]['pali'], 'Pāli quote differs from the original source row')
            check(result.get('sinhala') == self.rows[ref]['sinhala'], 'Sinhala quote differs from the original source row')
        return ref

    def any_receipts(self, value, scope):
        """Inspect every citation in returned lists, comparisons and paths."""
        count = 0
        if isinstance(value, dict):
            if 'source_pali' in value or 'source_sinhala' in value:
                self.receipt(value, scope)
                count += 1
            for child in value.values():
                count += self.any_receipts(child, scope)
        elif isinstance(value, list):
            for child in value:
                count += self.any_receipts(child, scope)
        return count

    def evaluate(self, case, data):
        opts, expect = case['args'], case['expect']
        limit = opts.get('limit', 10)
        scope = opts.get('collection')
        kind = expect['kind']
        cited = self.any_receipts(data, scope)
        if kind == 'empty':
            check(isinstance(data, dict), 'Out-of-scope query needs a structured response')
            check(set(data.get('indexed_collections', [])) == self.collections, 'Out-of-scope coverage does not list the indexed collections')
            check(isinstance(data.get('coverage_note'), str) and data['coverage_note'].strip(), 'Missing coverage note')
            check(cited == 0 and not data.get('results') and not data.get('hops') and not data.get('texts')
                  and not data.get('found'), 'Out-of-scope query invented a match or citation')
        elif kind == 'search':
            hits = data if isinstance(data, list) else data.get('results', [])
            check(0 < len(hits) <= limit, 'Search did not find results or ignored limit')
            check(hits[0]['id'] == expect['first'], 'Expected canonical concept was not the top hit')
            for hit in hits:
                check(hit['id'] in self.nodes, 'Search fabricated a node')
                check(not scope or self.hubs[hit['id']].get(scope), 'Search leaked a concept outside the collection')
        elif kind == 'compare':
            check(data['concept']['id'] == opts['concept_id'], 'Comparison returned the wrong concept')
            expected_books = {scope} if scope else self.collections
            check(set(data['texts']) == expected_books, 'Wrong comparison collection set')
            required = set(expect.get('books', []))
            if expect.get('no_match'):
                check(data.get('reason')=='no_match' and cited==0 and all(entry['verified_edges']==0 for entry in data['texts'].values()), 'Known concept fabricated an attestation in unobserved collection')
                check(set(data.get('indexed_collections', [])) == self.collections and data.get('coverage_note'), 'No-match comparison omitted coverage')
            check(required <= expected_books, 'Golden comparison named an unindexed collection')
            for book, entry in data['texts'].items():
                graph_edges = self.hubs[opts['concept_id']][book]
                check(entry['verified_edges'] == len(graph_edges), 'Wrong per-book edge total')
                check(book not in required or graph_edges, 'A required comparison book lost its attestation')
                check(entry['distinct_receipts'] == len({e['sutta_ref'] for e in graph_edges}), 'Wrong distinct receipt total')
                check(entry['relation_counts'] == dict(Counter(e['relation_type'] for e in graph_edges)), 'Wrong per-relation total')
                check((0 < len(entry['examples']) <= limit) if graph_edges else not entry['examples'],
                      'Comparison examples ignored limit or invented receipts')
                refs = {example['ref'] for example in entry['examples']}
                check(refs <= {e['sutta_ref'] for e in graph_edges}, 'Example receipt does not support the compared concept')
                check(set(expect.get('examples', {}).get(book, [])) <= refs, 'A pinned comparison collection citation is missing')
        elif kind == 'path':
            hops = data.get('hops', [])
            check(data['found'] and 0 < len(hops) <= limit, 'Path missing or over limit')
            check(ref_tuple(hops[0]) == tuple(expect['first']), 'Path changed a pinned causal predicate or citation')
            check(hops[0]['direction'] == expect['direction'], 'Wrong traversal direction')
            check(data['distance'] >= len(hops), 'Invalid path distance')
            truncated = expect.get('truncated', False)
            if truncated:
                check(data['distance'] > len(hops) and data.get('truncated') is True, 'Partial path was not marked truncated')
            else:
                check(data['distance'] == len(hops) and hops[-1]['to'] == opts['to_concept'], 'Path does not reach the requested target')
            current = opts['from_concept']
            for hop in hops:
                src, rel, dst, ref = ref_tuple(hop)
                check((src, rel, dst, ref) in self.edges, 'Returned hop is not an asserted verified predicate')
                check(hop['from'] == current, 'Broken path continuity')
                expected = (src, dst) if hop['direction'] == 'forward' else (dst, src)
                check(hop['direction'] in {'forward', 'reverse'} and (hop['from'], hop['to']) == expected, 'Predicate direction was silently reversed')
                check(not opts.get('directed') or (hop['direction'] == 'forward' and rel not in {'mentions', 'part_of'}),
                      'Directed path traversed a reversed or non-semantic edge')
                self.receipt(hop['receipt'], scope, require_pair=True)
                current = hop['to']
        elif kind == 'receipt':
            check(self.receipt(data, scope, require_pair=True) == expect['ref'], 'Wrong root citation')
            check(self.graph['anchors'][expect['ref']] == expect['anchor'], 'Golden anchor changed')
            if 'anchor_end' in expect:
                check(self.metadata[expect['ref']].get('bjt_anchor_end') == expect['anchor_end'], 'Golden range end changed')
        elif kind == 'segments':
            check(data['sutta_id'] == expect['sutta_id'], 'Wrong sutta')
            check(0 < len(data['segments']) <= limit, 'Sutta segment limit not honored')
            check(data['segments'][0]['ref'] == expect['first'], 'Wrong first BJT segment')
            check(data['total_segments'] == sum(self.metadata[r]['sutta_id'] == data['sutta_id'] for r in self.indexed),
                  'Sutta total does not match indexed segments')
        else:
            raise ValueError('Unknown golden assertion kind')
        return cited


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--endpoint', help='Optional public Streamable HTTP MCP endpoint (default: local stdio)')
    p.add_argument('--graph', type=Path, default=ROOT/'graph'/'verified_graph.json')
    p.add_argument('--out', type=Path, help='Optional quote-free JSON summary path')
    args = p.parse_args()
    if args.endpoint:
        endpoint = urlsplit(args.endpoint)
        if not (endpoint.hostname and endpoint.scheme == 'https' and not (endpoint.username or endpoint.password)):
            p.error('--endpoint must be an HTTPS URL without credentials')
    config = ROOT/'evals'/'golden_queries.json'
    cases = load(config)['cases']
    check(len(cases) == len({c['id'] for c in cases}) == 549+12+12, 'Expected exactly 573 uniquely named golden queries')
    graph = args.graph.resolve()
    oracle = GroundingOracle(load(graph), bool(args.endpoint))
    argv = ['node', str(ROOT/'mcp'/'eval-client.mjs'), str(config), str(graph)]
    if args.endpoint:
        argv.append(args.endpoint)
    run = subprocess.run(argv, capture_output=True, text=True, encoding='utf-8', timeout=180)
    if run.returncode:
        raise RuntimeError('MCP client could not complete its handshake or queries: '+run.stderr.strip()[:450])
    received = json.loads(run.stdout)
    check({t['name'] for t in received['tools']} == TOOLS, 'MCP exposed an unexpected tool list')
    check(all(t.get('annotations', {}).get('readOnlyHint') is True for t in received['tools']), 'Tool is not declared read-only')
    check(all({'collection','limit'} <= set(t['inputSchema']['properties']) for t in received['tools']), 'A tool lacks collection or limit')
    check([x['id'] for x in received['output']] == [c['id'] for c in cases], 'MCP response set is incomplete or out of order')
    checks, groups, cited = [], defaultdict(lambda: {'passed':0,'total':0}), 0
    for c, result in zip(cases, received['output']):
        rec = {'id': c['id'], 'kind': c['expect']['kind'], 'passed': True}
        try:
            check('error' not in result, 'Tool returned an MCP error rather than a grounded result')
            cited += oracle.evaluate(c, result['data'])
        except (ValueError, TypeError, AttributeError, KeyError, IndexError) as exc:
            rec.update(passed=False, error=str(exc))
        checks.append(rec)
        groups[rec['kind']]['total'] += 1
        groups[rec['kind']]['passed'] += int(rec['passed'])
    score = {'transport':'http' if args.endpoint else 'stdio', 'passed':sum(x['passed'] for x in checks), 'total':len(checks),
             'receipt_occurrences_checked':cited, 'by_kind':dict(groups), 'cases':checks}
    text = json.dumps(score, ensure_ascii=False, indent=2)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text+'\n', encoding='utf-8')
    print(text)
    return 0 if score['passed'] == score['total'] else 1


if __name__ == '__main__':
    sys.exit(main())
