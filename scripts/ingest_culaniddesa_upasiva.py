"""Pinned Upasīvasuttaniddesa, native kn-nc-5 pages 13–23."""
from ingest_culaniddesa_native_pair import build_native
CFG=dict(name='Upasīva',prefix='nc7',chapter=6,start=13,counts=[6,9,4,8,7,6,7,5,8,7,6],
 pi='උපසීවසුත්තනිද්දෙසො',si='උපසීව සූත්‍ර නිර්දේශය',
 headings=dict(zip([(13,1),(14,6),(16,3),(17,4),(19,0),(20,0),(21,3),(22,3)],map(str,range(1,9)))),
 markers={(14,4),(16,1),(17,2),(18,4),(19,5),(21,1),(22,1),(23,2)},
 repeats={(14,5),(16,2),(17,3),(18,5),(19,6),(21,2),(22,2),(23,3)},
 cited={(14,1)},continuations={(15,0)},
 witness='d2ba31bc022eedd6aaf9c44bc5fb9c18ec63e40e49160809f8fb26a6ddeeed78',
 sizes=[8,7,6,6,4,5,5,6],roles=dict(root_verse=8,quoted_verse=1,exposition=38))
def build_culaniddesa_upasiva(raw,_): return build_native(raw,CFG)
