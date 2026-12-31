"""Pinned Nandasuttaniddesa, native kn-nc-5 pages 24–35, with 2:1 range."""
from ingest_culaniddesa_native_pair import build_native
CFG=dict(name='Nanda',prefix='nc8',chapter=7,start=24,counts=[9,8,5,6,8,7,8,5,6,7,6,8],
 pi='නන්දසුත්තනිද්දෙසො',si='නන්ද සූත්‍ර නිර්දේශය',
 headings=dict(zip([(24,1),(25,0),(27,0),(28,5),(30,0),(32,0),(34,0)],['1','2','3','4','5-6','7','8'])),
 heading_texts={(30,0):('7-5, 6','7-5, 6.')},
 markers={(24,7),(25,5),(26,3),(28,3),(29,5),(31,3),(33,5),(35,5)},
 repeats={(24,8),(26,4),(28,4),(29,6),(31,4),(33,6),(35,6)},
 cited={(25,6),(25,7),(26,0),(26,1)},
 ranges={(30,1):{'pali':[{'page_idx':30,'entry_idx':1},{'page_idx':30,'entry_idx':2}],'sinhala':[{'page_idx':30,'entry_idx':1}]}},
 range_skip={(30,2)},
 witness='ff6e12f3cfa8a2372c2571cfcd9a815514299edad59606c1fc6706ba70746041',
 sizes=[5,9,8,7,9,10,10],roles=dict(root_verse=7,quoted_verse=4,exposition=47))
def build_culaniddesa_nanda(raw,_): return build_native(raw,CFG)
