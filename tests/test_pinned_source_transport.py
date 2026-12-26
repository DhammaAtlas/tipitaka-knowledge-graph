import hashlib
import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
import sys

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
import ingest_bjt as ingest

def err(status):
    return HTTPError('https://raw.githubusercontent.com/pinned',status,'test',{},io.BytesIO(b''))

class PinnedSourceTransportTests(unittest.TestCase):
    def test_capacity_errors_retry_same_url_and_verify_exact_hash(self):
        raw=b'exact immutable source'
        with tempfile.TemporaryDirectory() as d, patch.object(ingest,'RAW',Path(d)), patch.dict(ingest.INPUTS,{'fixture.json':('fixture',hashlib.sha256(raw).hexdigest())}), patch.object(ingest,'urlopen',side_effect=[err(503),err(502),io.BytesIO(raw)]) as request, patch.object(ingest,'sleep') as delay:
            self.assertEqual(ingest.read_raw('fixture.json',True),raw)
            self.assertEqual((Path(d)/'fixture.json').read_bytes(),raw)
            self.assertEqual(request.call_count,3)
            self.assertEqual(len(set(c.args[0] for c in request.call_args_list)),1)
            self.assertEqual([c.args[0] for c in delay.call_args_list],[2,8])
    def test_exhaustion_and_denials_fail_without_alternate_request(self):
        with patch.object(ingest,'urlopen',side_effect=[err(503) for _ in range(4)]) as request, patch.object(ingest,'sleep') as delay:
            with self.assertRaises(HTTPError): ingest.fetch_pinned_source('https://raw.githubusercontent.com/pinned')
            self.assertEqual(request.call_count,4)
            self.assertEqual([c.args[0] for c in delay.call_args_list],[2,8,20])
        for status in (401,403,404,429):
            with patch.object(ingest,'urlopen',side_effect=err(status)) as request, patch.object(ingest,'sleep') as delay:
                with self.assertRaises(HTTPError): ingest.fetch_pinned_source('https://raw.githubusercontent.com/pinned')
                self.assertEqual(request.call_count,1)
                delay.assert_not_called()
    def test_wrong_body_never_written_or_retried(self):
        with tempfile.TemporaryDirectory() as d, patch.object(ingest,'RAW',Path(d)), patch.dict(ingest.INPUTS,{'fixture.json':('fixture',hashlib.sha256(b'exact').hexdigest())}), patch.object(ingest,'urlopen',return_value=io.BytesIO(b'wrong')) as request, patch.object(ingest,'sleep') as delay:
            with self.assertRaisesRegex(ValueError,'Pinned SHA-256 mismatch'): ingest.read_raw('fixture.json',True)
            self.assertEqual(request.call_count,1)
            delay.assert_not_called()
            self.assertFalse((Path(d)/'fixture.json').exists())
