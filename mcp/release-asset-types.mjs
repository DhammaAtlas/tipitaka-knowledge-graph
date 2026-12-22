/** Release asset routes are an allowlist, not a general-purpose static proxy.
 * Existing public font URLs are Vite content-hashed. Their exact OFL texts
 * travel beside the binaries; no generated application JS/CSS is accepted.
 */
export function releaseAssetType(route){
 if(/^\/data\/(?:core_graph|mcp_core_index|(?:(?:mcp_)?collections|titles)\/[a-z][a-z0-9_-]*)\.json$/.test(route))return 'application/json; charset=utf-8';
 if(/^\/assets\/(?:noto-sans-sinhala-sinhala-400-normal|cormorant-garamond-latin-600-normal)-[A-Za-z0-9_-]+\.woff2$/.test(route))return 'font/woff2';
 if(/^\/assets\/(?:noto-sans-sinhala-sinhala-400-normal|cormorant-garamond-latin-600-normal)-[A-Za-z0-9_-]+\.woff$/.test(route))return 'font/woff';
 if(/^\/licenses\/(?:noto-sans-sinhala|cormorant-garamond)-OFL\.txt$/.test(route))return 'text/plain; charset=utf-8';
 return null;
}
