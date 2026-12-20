# MCP grounding evals

Run from the repository root after generating the verified graph:

```sh
npm --prefix mcp ci
python scripts/run_evals.py --out out/eval-summary.json
```

To run the same 84 cases against the public deployment:

```sh
python scripts/run_evals.py --endpoint https://dhammapada-cosmos.laceypigeon64.chatgpt.site/api/mcp --out out/eval-public-summary.json
```

The runner uses the official MCP client and the local pinned BJT inputs and verified graph as a citation oracle. Every returned receipt URL is checked against the exact native Pāli/Sinhala anchor. The local server must return verbatim paired text on direct receipts and path hops; the public server must not redistribute it. The suite also checks multilingual and fuzzy search, scope refusals, parameters and limits, and exact predicate direction. Uragavagga cases pin the opening and the Mettā Sutta bilingual receipt, compare verified Mettā attestations within that collection, and still reject unindexed books. A backwards navigation hop must keep its asserted predicate. A directed path cannot be assembled from mentions or chapter membership.

These deterministic protocol and grounding checks do not judge doctrinal interpretation or measure graph-wide precision and recall. The JSON summary includes no passage text and counts checked receipt occurrences, so a reference may occur more than once. A failed case exits nonzero.
