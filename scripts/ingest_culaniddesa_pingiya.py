"""Exact native Piṅgiya exposition window."""
from ingest_culaniddesa_native_pair import build_native
CFG={'name': 'Piṅgiya', 'start': 102, 'counts': [7, 7, 3, 8, 8, 6, 2], 'chapter': 16, 'prefix': 'nc17', 'pi': 'පිඞ්ගියසුත්තනිද්දෙසො', 'si': 'පිඞ්ගිය සූත්\u200dර නිර්දේශය', 'headings': {(102, 1): 1, (103, 4): 2, (105, 4): 3, (106, 4): 4}, 'markers': {(103, 2), (106, 2), (107, 3), (105, 2)}, 'repeats': {(105, 3), (103, 3), (106, 3), (107, 4)}, 'cited': set(), 'quoted_prose': set(), 'continuations': {(104, 0), (108, 0)}, 'sizes': [7, 7, 5, 8], 'roles': {'root_verse': 4, 'exposition': 23}, 'witness': '398f5b16f27a2c4c950b58ff89ed6c9183e9cc63fb7a2a6554b513daa7224d89'}
def build_culaniddesa_pingiya(raw,_):return build_native(raw,CFG)
