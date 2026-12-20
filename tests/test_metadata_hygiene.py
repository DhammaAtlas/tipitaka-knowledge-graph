"""Pāli display metadata and machine-readable IDs never replace source receipts."""
import json
from pathlib import Path
import unittest

GRAPH = Path(__file__).resolve().parents[1] / 'graph'
EXAMPLES = {
    'jati': 'ජාති', 'issa': 'ඉස්සා', 'becoming': 'භව', 'contact': 'ඵස්ස',
    'feeling': 'වෙදනා', 'ignorance': 'අවිජ්ජා', 'lust': 'රාග', 'fear': 'භය',
    'grief': 'සොක', 'good_destiny': 'සුගති', 'nonviolence': 'අවිහිංසා',
    'ending_suffering': 'දුක්ඛස්සන්ත', 'mara_bondage': 'මාරබන්ධන',
    'unattractiveness_meditation': 'අසුභභාවනා', 'welfare': 'අත්ථ',
}


def load(name):
    return json.loads((GRAPH / name).read_text(encoding='utf-8'))


class MetadataHygieneTest(unittest.TestCase):
    def test_ids_and_pali_display_labels(self):
        nodes = {node['id']: node for node in load('nodes.json')}
        for node_id, node in nodes.items():
            self.assertTrue(node_id.isascii(), node_id)
            self.assertRegex(node['name_pali'], r'[\u0d80-\u0dff]', node_id)
        for key, name in EXAMPLES.items():
            self.assertEqual(nodes[key]['name_pali'], name)
        self.assertIn('editorial', nodes['corrupt_mind_deeds']['description'])
        for filename in ('edges.json', 'needs_review.json'):
            for edge in load(filename):
                self.assertIn(edge['source_id'], nodes)
                self.assertIn(edge['target_id'], nodes)
        hubs = load('verification_report.json')['research_context']['cross_text_hubs']
        for key, hub in hubs.items():
            self.assertEqual(hub['name_pali'], nodes[key]['name_pali'])
            self.assertNotEqual(hub['name_pali'], '—')
