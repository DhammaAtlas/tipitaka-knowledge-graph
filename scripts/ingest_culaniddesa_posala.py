"""Exact native Posāla exposition window."""
from ingest_culaniddesa_native_pair import build_native
CFG={'name': 'Posāla', 'start': 77, 'counts': [5, 3, 9, 8, 2, 3, 2, 7, 8], 'chapter': 14, 'prefix': 'nc15', 'pi': 'පොසාලසුත්තනිද්දෙසො', 'si': 'පෝසාල සූත්\u200dර නිර්දේශය', 'headings': {(77, 1): 1, (79, 4): 2, (80, 4): 3, (84, 3): 4}, 'markers': {(84, 1), (82, 2), (85, 4), (79, 2), (80, 2)}, 'repeats': {(84, 2), (79, 3), (80, 3), (85, 5)}, 'cited': set(), 'quoted_prose': {(80, 7), (81, 0), (82, 0), (83, 0), (78, 1)}, 'continuations': {(84, 0)}, 'sizes': [8, 6, 10, 8], 'roles': {'root_verse': 4, 'exposition': 23, 'quoted_prose': 5}, 'witness': '9d4b7ace142374592a26342eeddc1b4b42ffefcb3faede442c45cac6a8050dfa'}
def build_culaniddesa_posala(raw,_):return build_native(raw,CFG)
