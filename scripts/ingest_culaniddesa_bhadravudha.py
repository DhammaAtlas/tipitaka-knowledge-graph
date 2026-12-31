"""Exact native Bhadrāvudha exposition: paired row witness."""
from ingest_culaniddesa_native_pair import build_native
CFG={'name': 'Bhadrāvudha', 'start': 61, 'counts': [4, 5, 7, 7, 7, 7], 'chapter': 12, 'prefix': 'nc13', 'pi': 'භද්රාවුධසුත්තනිද්දෙසො', 'si': 'භද්\u200dරාවුධ සූත්\u200dර නිර්දේශය', 'headings': {(61, 1): 1, (63, 0): 2, (64, 3): 3, (65, 4): 4}, 'markers': {(65, 2), (62, 3), (64, 1), (66, 3)}, 'repeats': {(65, 3), (62, 4), (64, 2), (66, 4)}, 'cited': {(63, 4)}, 'quoted_prose': set(), 'continuations': set(), 'sizes': [5, 7, 5, 6], 'roles': {'root_verse': 4, 'exposition': 18, 'quoted_verse': 1}, 'witness': '3d99b7e586aa3d85b74372970a8bd32f37cf9035b4144b73478b422041667a0c'}
def build_culaniddesa_bhadravudha(raw,_):return build_native(raw,CFG)
