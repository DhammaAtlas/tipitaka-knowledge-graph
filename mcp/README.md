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

- `search_concepts(query)`: matches Sinhala, Sinhala-script Pāli, English and ASCII/Roman IDs (case/Latin diacritics folded). Returns up to 20 matches.
- `get_verse_receipt(ref)`: e.g. `dhp21` or `ud1.1#s02`; returns exact original strings and both Tipitaka.lk links. A bare Udāna sutta ID lists the available verified segments without merging them into a new quote.
- `find_sutta_path(from_concept,to_concept)`: shortest undirected browsing route by hop count, using original edge direction labels and a verbatim receipt per hop.
- `compare_concept_across_texts(concept_id)`: counts by text and relation, and up to five example receipt links per text. Counts cover verified graph edges, not every occurrence in the original corpus.

Unit and integration tests launch a real SDK stdio client and server. To repeat the protocol test with a full regenerated multi-text graph, run it with the environment variable `TIPITAKA_TEST_GRAPH` set to the absolute path of `graph/verified_graph.json`.
