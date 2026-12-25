"""Reproduce the v132 evidence audit sampling and exact bilingual fingerprints.

A bounded editorial sample, not a population precision/recall estimate.
Later corpus/lexicon versions may change the selected sample; historical sample
receipts remain pinned and current sampling is independently checked.
"""
import hashlib
import json
from collections import defaultdict
from pathlib import Path
from unittest import TestCase

ROOT = Path(__file__).resolve().parents[1]
BASELINE_HASHES = {
    "graph/verified_graph.json": "c8cfae7dd86ee9d3a6c293b8ca180ba18d1c92cd7aa4d40e2b9a37b916a30dc1",
    "graph/needs_review.json": "882a39898a75dd35672902ae4421ec92a0e8c5c2ba9d6dd895fff795702e546c",
    "data/processed/verses.json": "a465332c7a4c370ec92246f7f12979bf190b0a8a506e952effa71cc681171e85",
}
BASELINE_SAMPLE = [
    ('snp', 'snp1', 'verified', 'snp1.1#s17', 'bhikkhu', '5688b7e7e85d9944b45b893897b231d0842982beabbc5689af22edb2244adef4'),
    ('snp', 'snp1', 'verified', 'snp1.1#s13', 'bhikkhu', '78f8e9eb52bb78fc90b681960976c32ae34f8c270bdae84c2b92722765cb19d1'),
    ('snp', 'snp2', 'verified', 'snp2.3#s02', 'pandita', '2fc3f512305c7a27eb552a32a9929528df3ebf4c51d4a581a17284c95dee5e0a'),
    ('snp', 'snp2', 'verified', 'snp2.13#s03', 'bhikkhu', 'c4bc3e846e99dbf5e5be50f7418cfd7c451f8e01623d3d4aa8bb2a557300c714'),
    ('snp', 'snp3', 'verified', 'snp3.2#s04', 'punna', '8a2e3ca60eb1db067c06f18e4d5870cc0692ffde493d4e36f4827cf63725efb9'),
    ('snp', 'snp3', 'verified', 'snp3.12#s20', 'consciousness', '3e0019fa8db3eb3a042fac2e1513183cad7c3a14075ded034ace2b24fd8fdbd2'),
    ('snp', 'snp4', 'verified', 'snp4.13#s10', 'sacca', 'fdae6c7a1b949ee95e924ad88d31e4c876a440134462cff10b8fd0cd09018ec8'),
    ('snp', 'snp4', 'verified', 'snp4.11#s04', 'lobha', '56bd41296837ffd99444f8ace9fca3851f575f78944135a52a55292c07744d61'),
    ('snp', 'snp5', 'verified', 'snp5.6#s02', 'nibbana', 'f4b45f3a5540d21e1120d5dc6a550e58179c1c927bb9ebc80de8493f8f76f84b'),
    ('snp', 'snp5', 'verified', 'snp5.1#s10', 'citta', '2917ded9a558f366caf30010e53831873f3f6f73de72fd70ca661cacbda058f6'),
    ('snp', 'snp1', 'held', 'snp1.12#s10', 'akusala', 'ea9c7ca1588a8a057eb97b3fb6763802f4a00aa4fa7740ba2fe44d66d43c700f'),
    ('snp', 'snp1', 'held', 'snp1.2#s06', 'akusala', '7659826350b8ff69bf4514da2c97d837c3eb4520f25ea57dbee0b40f3e0487cf'),
    ('snp', 'snp2', 'held', 'snp2.3#s05', 'akusala', '4c006abd42bf6b5d95bb5acf3c29e03bb4ae0e3fd108081239ba05106a2cd34c'),
    ('snp', 'snp2', 'held', 'snp2.7#s25', 'dana', '9a33d6a4efe2c3dffb1d07b037fc2a7cab6564240a24c62b8901360191fc4c85'),
    ('snp', 'snp3', 'held', 'snp3.10#s32', 'akusala', '80813141fdb49af0cfdadf45765832930ac8ebbfa617ea45b884a8c67c94ad28'),
    ('snp', 'snp3', 'held', 'snp3.11#s29', 'tanha', '0d14a0587ad8c02e52e2a30698b9c7c3ac4dac01e48dd8570a6d710cb16df622'),
    ('snp', 'snp4', 'held', 'snp4.13#s14', 'dana', '3335656bcab698f9635380838497b8e3184c2ba7d39727272b8b850bd35619b7'),
    ('snp', 'snp4', 'held', 'snp4.7#s04', 'bhikkhu', '922df43b1b025f357620f1dc7a778f2055082d905d307d7ade8d6865cd2d5126'),
    ('snp', 'snp5', 'held', 'snp5.1#s28', 'buddha', '8af7f41f304dd4acb9099012b59e7f3d3e7837ebe8830ebff5b19b9ea928a768'),
    ('snp', 'snp5', 'held', 'snp5.5#s09', 'dana', 'f494f933a55ec0f80e7345fa890a924be25fde55b05e7d059c807bf4bf1b5e57'),
    ('khp', 'khp', 'verified', 'khp6#s10', 'sacca', 'f49f6fb51aed6b3d5313feb24c7387a57978a28fa1716cac41b01069a4033c61'),
    ('khp', 'khp', 'verified', 'khp8#s06', 'sila', 'f3a24e1d19efd1525f98be2af818ed406a6572bb35266002d22492bde26e2d8f'),
    ('khp', 'khp', 'verified', 'khp5#s10', 'dhamma', '5b77f5155e00cae0c36ecc51da681042d8c1b9c4018789f57d4f4bb6601172ba'),
    ('khp', 'khp', 'verified', 'khp5#s08', 'appamada', '7e22d385a3851314af309db0638c5c45a555c1b5df74532fa35b7a2aad26e946'),
    ('khp', 'khp', 'verified', 'khp6#s12', 'buddha', 'b9514b54e5aeae413611eb797fb212a2787de704dfdb8961a715149f7d7e18d0'),
    ('khp', 'khp', 'verified', 'khp9#s05', 'sukha', '386bcb363d4d2b749cbc0e1497b6f6b63e5446d5d0d4dd7a9747d28a37f2eccf'),
    ('khp', 'khp', 'verified', 'khp2#s08', 'training_precepts', '40a29d3d29d1d53e03612d8f248d695027c8c722b5166ececc1f3b99c5fd3191'),
    ('khp', 'khp', 'verified', 'khp9#s08', 'citta', '29f7741a56d586aad273e0253b0fbd55e5006bdf8cad371d29f343621ed9869b'),
    ('khp', 'khp', 'verified', 'khp4#s08', 'magga', 'ff29e4634d201ed4aeb2df042dda063df4f3859811f6014ca7e28b85c2abdb33'),
    ('khp', 'khp', 'verified', 'khp6#s03', 'buddha', '9dcd9d172705441c2b56a9d9ee10552e08f73b218e2ab4dac4c3987a8135f1e9'),
    ('khp', 'khp', 'held', 'khp6#s04', 'dispassion', '480ffcb8f110bbf95782451d50a125ce33da7d3c56bbbb6316610b7a1aae4219'),
    ('khp', 'khp', 'held', 'khp9#s05', 'metta', '386bcb363d4d2b749cbc0e1497b6f6b63e5446d5d0d4dd7a9747d28a37f2eccf'),
    ('khp', 'khp', 'held', 'khp4#s03', 'upekkha', 'b1496ccd278f946d5b11c771c428f9d90cf2cafc2d3945ca6511c34fbcf86c7a'),
    ('khp', 'khp', 'held', 'khp6#s04', 'citta', '480ffcb8f110bbf95782451d50a125ce33da7d3c56bbbb6316610b7a1aae4219'),
    ('khp', 'khp', 'held', 'khp8#s11', 'punna', 'c8a4838e3ae24ece2bfd2f531f494e23df664f2e52f56854baf3f411b6c89508'),
    ('khp', 'khp', 'held', 'khp6#s10', 'identity_view', 'f49f6fb51aed6b3d5313feb24c7387a57978a28fa1716cac41b01069a4033c61'),
    ('khp', 'khp', 'held', 'khp7#s07', 'sati', 'ac77e04fb3a267da1d4110e89b71385936c76c940d046422e9fc644964aa4651'),
    ('khp', 'khp', 'held', 'khp4#s05', 'sanna', 'fc3679f1a1a1045a10e95a6643f89ced879a5228c1e04010f2f62a2b2656f5a6'),
    ('khp', 'khp', 'held', 'khp6#s07', 'panna', '271db250834e5e6ba9c043c9b614b949e2b2e519c4da5d9cf36aa45ec812cbef'),
    ('khp', 'khp', 'held', 'khp9#s02', 'sacca', '7b6dcbcac2add5f6d549da3a77c452133b6cd7d0eaad8b4aab6d403b35e29e73'),
 ]


def sha(value):
    return hashlib.sha256(value).hexdigest()


def receipt_sha(row):
    return sha((row["pali"] + "\0" + row["sinhala"]).encode("utf-8"))


class SampleEvidenceAuditTest(TestCase):
    def test_deterministic_sample_and_exact_receipts(self):
        raw = {path: (ROOT / path).read_bytes() for path in BASELINE_HASHES}
        graph = json.loads(raw["graph/verified_graph.json"])
        held = json.loads(raw["graph/needs_review.json"])
        index = json.loads(raw["data/processed/verses.json"])
        rows = {r["id"]: r for r in index["verses"]}
        rows.update({r["id"]: r for z in index.values() if isinstance(z, dict)
                     for r in z.get("segments", [])})
        sample = []
        counts = {}
        for book in ("snp", "khp"):
            for status, edges in (("verified", graph["edges"]), ("held", held)):
                strata = defaultdict(list)
                for e in edges:
                    ref = e["sutta_ref"]
                    if e["relation_type"] != "mentions" or not ref.startswith(book):
                        continue
                    stratum = ref.split(".")[0] if book == "snp" else book
                    strata[stratum].append(e)
                counts[(book,status)] = sum(map(len,strata.values()))
                self.assertEqual(set(strata), {f"snp{i}" for i in range(1,6)}
                                 if book == "snp" else {"khp"})
                for stratum, edges in sorted(strata.items()):
                    def key(edge):
                        return sha(("v132-audit|" + edge["sutta_ref"] + "|" +
                                    edge["target_id"]).encode("utf-8"))
                    self.assertEqual(len({key(e) for e in edges}), len(edges))
                    quota = 2 if book == "snp" else 10
                    self.assertGreaterEqual(len(edges), quota)
                    for e in sorted(edges, key=key)[:quota]:
                        row = rows[e["sutta_ref"]]
                        self.assertEqual(e["evidence_quote_pali"], row["pali"])
                        self.assertEqual(e["evidence_quote_sinhala"], row["sinhala"])
                        sample.append((book,stratum,status,e["sutta_ref"],
                                       e["target_id"],receipt_sha(row)))
        self.assertEqual(len(sample),40)
        # Immutable receipt fingerprints for the historical audit, even if
        # later ingestion changes unrelated counts or candidate classifications.
        for _, _, _, ref, _, fingerprint in BASELINE_SAMPLE:
            self.assertEqual(receipt_sha(rows[ref]),fingerprint,ref)
        # Exact original selection is asserted for the original population.
        # Future corpus additions/lexicon changes must not lock CI to v132.
        if all(sha(raw[path]) == digest for path,digest in BASELINE_HASHES.items()):
            self.assertEqual(counts,{("snp","verified"):1154,("snp","held"):2264,
                                     ("khp","verified"):91,("khp","held"):194})
            self.assertEqual(sample,BASELINE_SAMPLE)
