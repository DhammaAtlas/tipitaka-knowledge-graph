"""Chapter 2 scope, exact shared translation, and strict preservation of v137."""
from pathlib import Path
import json,unittest,sys,copy,hashlib
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from ingest_mahaniddesa_guha import build_mahaniddesa_guha,ROOTS,REPEATS,TRANSITIONS,HEADINGS
from ingest_bjt import read_raw
from source_ranges import verify_source_ranges
class GuhaTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=read_raw('kn-mn.json');cls.book=json.loads(cls.raw);cls.section=build_mahaniddesa_guha(cls.raw,b'')
 def test_scope_exact(self):
  r=self.section['segments'];self.assertEqual(len(r),114);self.assertEqual([s['segment_count'] for s in self.section['suttas']],[22,16,8,28,6,8,10,16])
  self.assertEqual((r[0]['id'],r[0]['bjt_anchor'],r[-1]['id'],r[-1]['bjt_anchor']),('mnd2.1#s01','kn-mn/15-4','mnd2.8#s16','kn-mn/42-0'))
  self.assertEqual({(x['source_page'],x['source_entry']) for x in r if x['passage_role']=='root_verse'},ROOTS)
  self.assertFalse({(x['source_page'],x['source_entry']) for x in r}&(REPEATS|TRANSITIONS|set(HEADINGS)))
  self.assertEqual([x['id'] for x in r if 'source_entries' in x],['mnd2.8#s12'])
  verify_source_ranges(self.book,r)
  for x in r:
   p,i=x['source_page'],x['source_entry'];self.assertEqual(x['sinhala'],self.book['pages'][p]['sinh']['entries'][i]['text']);self.assertEqual(x['pali'],self.book['pages'][p]['pali']['entries'][i]['text']+('\n'+self.book['pages'][p]['pali']['entries'][i+1]['text'] if (p,i)==(40,6) else ''))
  def mutate(p,i,l,v):
   b=copy.deepcopy(self.book);b['pages'][p][l]['entries'][i]['text']=v;return json.dumps(b).encode()
  for loc in [(15,1,'pali','bad heading'),(42,3,'sinh','bad closure'),(42,5,'pali','bad next'),(40,6,'sinh','bad range'),(40,7,'sinh','fake translation'),(20,4,'sinh','not a reprise'),(34,0,'pali','2. 9.')]:
   with self.assertRaisesRegex(ValueError,'alignment'):build_mahaniddesa_guha(mutate(*loc),b'')
 def test_graph_preserved(self):
  g=json.loads((ROOT/'graph/verified_graph.json').read_text());report=json.loads((ROOT/'graph/verification_report.json').read_text())
  edges=[e for e in __import__('test_ontology_twentieth').prior_held(g['edges']) if e['sutta_ref'].startswith('mnd2.')];claims=[e for e in edges if e['relation_type'] not in {'mentions','part_of'}]
  self.assertEqual(len(claims),29);self.assertEqual(sum(e['relation_type']=='part_of' for e in edges),122);self.assertEqual(report['collections']['mnd-2']['mention_telemetry']['canonical_targets_scanned'],281)
  rows={r['id']:r for r in self.section['segments']}
  for e in claims:
   row=rows[e['sutta_ref']];self.assertEqual((e['evidence_quote_pali'],e['evidence_quote_sinhala']),(row['pali'],row['sinhala']));self.assertEqual(e['evidence_gate'],'reviewed_bilingual_fingerprint')
  from test_ontology_tenth import pre_tenth_graph
  g=pre_tenth_graph(g)
  old=dict(g);old['nodes']=[n for n in g['nodes'] if not n['id'].startswith('mnd2')];old['edges']=[e for e in g['edges'] if not e['sutta_ref'].startswith('mnd2.')]
  for f in ('anchors','record_metadata'):old[f]={k:v for k,v in g[f].items() if not k.startswith('mnd2.')}
  old['collections']={k:v for k,v in g['collections'].items() if k!='mnd-2'}
  self.assertEqual(hashlib.sha256((json.dumps(old,ensure_ascii=False,indent=2)+'\n').encode()).hexdigest(),'ff5705c8794a09ba13944ebd302e2447c9f990da6342b659b3087858dafc49f4')
