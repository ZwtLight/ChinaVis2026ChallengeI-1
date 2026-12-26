"""Run from the repository root with python -m unittest backend.test_module2."""
from pathlib import Path
from unittest import TestCase

from backend.app import DATA_DIR, app


class NetworkEndpointTests(TestCase):
    def test_exact_payload_and_revalidation(self):
        raw = (Path(DATA_DIR) / 'Module2' / 'data.js').read_bytes().strip()
        client = app.test_client()
        response = client.get('/api/module2_network')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.mimetype, 'application/json')
        self.assertTrue(response.get_json()['plays'])
        self.assertTrue(raw == b'window.OPERA_NETWORK_DATA = ' + response.data + b';')
        cached = client.get('/api/module2_network',
                            headers={'If-None-Match': response.headers['ETag']})
        self.assertEqual(cached.status_code, 304)
