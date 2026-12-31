"""Exact native Kappa exposition: paired row witness."""
from ingest_culaniddesa_native_pair import build_native
CFG={'name': 'Kappa', 'start': 47, 'counts': [5, 3, 4, 7, 8, 8, 7], 'chapter': 10, 'prefix': 'nc11', 'pi': 'කප්පසුත්තනිද්දෙසො', 'si': 'කප්ප සූත්\u200dර නිර්දේශය', 'headings': {(47, 1): 1, (50, 4): 2, (51, 5): 3, (52, 5): 4}, 'markers': {(48, 1), (52, 3), (50, 2), (53, 3), (51, 3)}, 'repeats': {(53, 4), (51, 4), (52, 4), (50, 3)}, 'cited': set(), 'quoted_prose': {(48, 2)}, 'continuations': set(), 'sizes': [11, 5, 5, 6], 'roles': {'root_verse': 4, 'exposition': 22, 'quoted_prose': 1}, 'witness': 'b300a896a302529139ae5511744e390a49cdc1cfa72c0da13156298b73a33beb'}
def build_culaniddesa_kappa(raw,_):return build_native(raw,CFG)
