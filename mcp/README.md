# Local read-only Tipiṭaka MCP

Generate the verified graph with the root README instructions. With Node.js 20+:

```sh
npm --prefix mcp ci
npm --prefix mcp test
```

Clients launch `node /absolute/path/to/tipitaka-knowledge-grap/mcp/server.mjs`.
The graph is resolved relative to the server file, not the client's working directory. After rebuilding, restart the server to refresh it. If needed, provide the absolute graph JSON path as the first server argument. Use only the trusted local verified export, not the public site's source-link-only graph. The process uses stdio and reads only that local file; it does not open a network listener or make network calls.

[Codex MCP reference](https://developers.openai.com/codex/mcp/):

```sh
codex mcp add tipitaka -- node "/absolute/path/to/tipitaka-knowledge-grap/mcp/server.mjs"
codex mcp list
```

[Claude Code MCP reference](https://code.claude.com/docs/en/mcp):

```sh
claude mcp add --transport stdio --scope user tipitaka -- node "/absolute/path/to/tipitaka-knowledge-grap/mcp/server.mjs"
claude mcp list
```

On Windows use a quoted full Windows path and, if the client does not have Node on PATH, supply the full path to `node.exe` instead of `node`.

- `search_concepts(query)`: matches Sinhala, Sinhala-script Pāli, English and ASCII/Roman IDs (case/Latin diacritics folded). Ranks exact labels and curated aliases ahead of prefix, substring and conservative typo matches.
- `get_verse_receipt(ref)`: e.g. `dhp21`, `ud1.1#s02` or `iti1#s01`; returns exact original strings and both Tipitaka.lk links. A bare Udāna or Itivuttaka sutta ID lists the available verified segments without merging them into a new quote.
- `find_sutta_path(from_concept,to_concept)`: shortest undirected browsing route by hop count, using original edge direction labels and a verbatim receipt per hop.
- `compare_concept_across_texts(concept_id)`: counts by text and relation, and up to five example receipt links per text. Counts cover verified graph edges, not every occurrence in the original corpus. The requested limit is an upper bound: a broad comparison approaching the 64 KiB response guard may use an explicitly reported lower sample ceiling for every collection, without changing exact counts or membership. Use a collection filter to request more examples. The guard itself is unchanged.

Unit and integration tests launch a real SDK stdio client and server. To repeat the protocol test with a full regenerated multi-text graph, run it with the environment variable `TIPITAKA_TEST_GRAPH` set to the absolute path of `graph/verified_graph.json`.

### Optional anonymous public MCP

The Worker-compatible module `remote.mjs` exports
`createRemoteMcpHandler(publicGraph)`. Mount the returned Fetch handler at
`/api/mcp` in a deployed HTTPS Worker. Pass **only** the source-free verified
data bundled for the public website; the handler rejects edge quote fields.
It does not fetch texts or access the file system, and only serves the same
four read-only tools. The public server returns exact citation IDs, relation
directions and Tipitaka.lk links, **not** verbatim Pāli or Sinhala body text.
Use local stdio and the locally built verified graph for exact bilingual
quotations.

After deploying, replace the example URL with the live endpoint:

```sh
codex mcp add tipitaka-public --url https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp
claude mcp add --transport http tipitaka-public https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp
```

See the official [Codex MCP instructions](https://developers.openai.com/learn/docs-mcp)
and [Claude Code MCP instructions](https://code.claude.com/docs/en/mcp).
The endpoint implements stateless Streamable HTTP with JSON POST responses
and no optional GET event stream. It rejects unexpected browser Origin
headers and bounds request and tool output sizes. The default allows no
browser Origin; native clients do not need to send one. For public operation,
set request rate limits at your hosting edge if needed.

Run `npm test` here to exercise both stdio and Streamable HTTP with the
official MCP test client. Optional fixture overrides:
`TIPITAKA_TEST_GRAPH=/absolute/path/to/verified_graph.json` (local bilingual)
and `TIPITAKA_TEST_PUBLIC_GRAPH=/absolute/path/to/source-free-graph.json` (public).

### Build the combined browser + MCP Worker

From the repo root, with Node 24+, generate the verified graph, install the
dependencies, and build the hosted viewer (PowerShell uses
`$env:VITE_HOSTED_RECEIPTS = '1'` before the build):

```sh
npm --prefix web ci
npm --prefix mcp ci
VITE_HOSTED_RECEIPTS=1 npm --prefix web run build
TIPITAKA_GRAPH_ASSET_DIR=deployment/graph-assets \
  node mcp/build-worker.mjs web/dist deployment/server/index.js graph/verified_graph.json --assets-only
```

Publish the contents of `deployment/graph-assets/` to immutable storage. The
package contains only verified labels, links, and coordinates: it never
publishes copied verse text or the full graph monolith. Set an exact HTTPS
asset prefix (with a trailing slash), and build the Worker using the same
graph and viewer build:

```sh
TIPITAKA_GRAPH_ASSET_BASE=https://raw.githubusercontent.com/OWNER/REPO/FULL_COMMIT_SHA/ \
  node mcp/build-worker.mjs web/dist deployment/server/index.js graph/verified_graph.json
```

Deploy `deployment/server/index.js` as the Worker ES module. The Worker keeps
the static UI and a small path/size/digest manifest, but all graph JSON is
external. It serves the same-origin viewer files and `POST /api/mcp`; the old
monolithic graph route now returns HTTP 410. An alternative to the HTTPS
prefix is a host-managed `ASSETS` binding (same paths), or a read-only R2
`GRAPH_ASSETS` binding with object keys `<asset sha256>/<relative path>`.

MCP handshake and tool listing read no graph assets. Search reads only the
small `mcp_core_index.json` entity catalogue, collection manifest and
attestation membership (compact bitsets over sorted physical collection IDs); it contains no passages, examples or semantic edges.
Scoped comparison, paths and exact/sutta receipt lookup read only the
requested or resolved physical collection shard. Unscoped comparison opens
the incident-edge partition of the requested entity; unscoped paths traverse
only needed fixed-fanout adjacency partitions (`entity-00`–`entity-15`).
The authoritative collection shards retain every original node and edge;
adjacency indexes duplicate only incident edges, minimal structural endpoint
IDs/types and verified locators to preserve deterministic shortest paths
without fetching one shard per physical book. Both are quote-free, versioned
compact tuples; query responses keep the established JSON contract.
Concurrent reads are deduplicated; fetched bytes are size- and digest-checked
and retained in a bounded isolate cache. Mixed-release, missing or
inconsistent assets fail rather than returning an invented receipt.

The viewer independently reads source text from Path Nirvana when a citation
is opened. Public MCP fetches only its release-pinned quote-free graph assets.
It is stateless, uses no account token or persistent SSE stream, and rejects
an unexpected browser Origin. A range-aware receipt retains its start link
plus validated `bjt_anchor_end` and aligned `source_entries` when supplied by
the verified pipeline.

### Query scope and coverage

All four tools accept optional `collection` (an indexed ID such as `dhp`,
`ud`, or `iti`, its label, or `All`) and `limit` (an integer, default 10,
maximum 50). Limits apply to search hits, sutta segment references, path hops
returned, or examples per text. Counts and shortest-path distance describe
the complete scoped result; a shortened list/path reports `truncated`.
An exact single receipt is never split.

Successful search results retain their array format. Search misses return
`results: []`. Missing and out-of-scope receipts return `found: false`; failed
paths return `found: false, hops: []`; an unknown concept comparison returns
`texts: {}`. Misses are ordinary tool results with a reason,
`indexed_collections`, and `coverage_note`: no indexed result is not evidence
of absence from the canon.

Search uses the original multilingual labels, a small conservative alias list
(`search.mjs`), and bounded typo matching. Aliases affect discovery only and
never imply a textual relationship. Paths preserve asserted source and target
on every hop and mark backward navigation as `direction: "reverse"`. Set
`directed: true` to follow only the asserted direction of semantic edges,
without navigating through verse co-occurrences or structural links. Even a
directed path is not a proof that a relationship composes across passages:
read each cited receipt, editorial scope and conditions.

Local stdio defaults to a 128 MiB graph-file ceiling. You can set
`TIPITAKA_MCP_MAX_GRAPH_MIB` to an integer from 1 to 256 before starting it.
The graph is indexed in memory; larger builds still need sufficient RAM.
