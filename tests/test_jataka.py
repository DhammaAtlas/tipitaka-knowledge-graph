import json,unittest
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from ingest_jataka import build_jataka
from ingest_bjt import read_raw
class JatakaTest(unittest.TestCase):
    def test_ekaka_uses_trailing_bjt_headings_and_native_numbers(self):
        source=read_raw('kn-jat.json')
        x=build_jataka(source)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(15,150,150))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1,151)))
        self.assertEqual(x['segments'][0]['bjt_anchor'],'kn-jat/0-7')
        self.assertEqual(x['suttas'][0]['heading_anchor'],'kn-jat/0-8')
        self.assertEqual(x['segments'][-1]['bjt_anchor'],'kn-jat/29-6')
    def test_reject_wrong_translation_and_trailing_heading(self):
        for page,entry,text in ((0,7,'2. wrong'),(0,8,'2. wrong')):
            b=json.loads(read_raw('kn-jat.json'));b['pages'][page]['sinh']['entries'][entry]['text']=text
            with self.assertRaises(ValueError):build_jataka(json.dumps(b,ensure_ascii=False).encode())

    def test_duka_exact_trailing_headings_and_shared_translation(self):
        from ingest_jataka import build_jataka_duka
        from source_ranges import verify_source_ranges
        source=read_raw('kn-jat.json');b=json.loads(source);x=build_jataka_duka(source)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(10,100,206))
        numbers=[n for r in x['segments'] for n in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)]
        self.assertEqual(numbers,list(range(151,358)))
        self.assertEqual(x['segments'][0]['id'],'jat2.1#s151')
        self.assertEqual(x['segments'][-1]['id'],'jat2.100#s357')
        row=next(r for r in x['segments'] if r['id']=='jat2.49#s249')
        self.assertEqual(row['bjt_anchor'],'kn-jat/45-2')
        self.assertEqual(row['bjt_anchor_end'],'kn-jat/45-3')
        self.assertEqual(row['sinhala'],b['pages'][45]['sinh']['entries'][2]['text'])
        self.assertNotIn('jat2.49#s250',[r['id'] for r in x['segments']])
        verify_source_ranges(b,x['segments'])

    def test_duka_reject_changed_shared_row_and_heading(self):
        from ingest_jataka import build_jataka_duka
        for p,i,text in [(45,2,'249. wrong'),(45,3,'250. wrong'),(48,11,'9. wrong')]:
            b=json.loads(read_raw('kn-jat.json'));b['pages'][p]['sinh']['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_duka(json.dumps(b,ensure_ascii=False).encode())

    def test_tika_preserves_exact_numbered_pairs_and_excludes_summaries(self):
        from ingest_jataka import build_jataka_tika
        source=read_raw('kn-jat.json');b=json.loads(source);x=build_jataka_tika(source)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(5,50,150))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(358,508)))
        self.assertEqual(x['segments'][0]['id'],'jat3.1#s358')
        self.assertEqual(x['segments'][0]['bjt_anchor'],'kn-jat/61-2')
        self.assertEqual(x['segments'][-1]['id'],'jat3.50#s507')
        self.assertEqual(x['segments'][-1]['bjt_anchor'],'kn-jat/79-4')
        self.assertEqual(x['recitation_markers_excluded'],6)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_tika_reject_wrong_translation_and_trailing_heading(self):
        from ingest_jataka import build_jataka_tika
        for p,i,text in [(61,2,'359. wrong'),(61,5,'2. wrong'),(79,11,'508. wrong')]:
            b=json.loads(read_raw('kn-jat.json'));b['pages'][p]['sinh']['entries'][i]['text']=text
            if (p,i)==(79,11):b['pages'][p]['pali']['entries'][i]['text']='508. wrong'
            with self.assertRaises(ValueError):build_jataka_tika(json.dumps(b,ensure_ascii=False).encode())

    def test_catukka_preserves_exact_numbered_pairs_and_excludes_summaries(self):
        from ingest_jataka import build_jataka_catukka
        source=read_raw('kn-jat.json');b=json.loads(source);x=build_jataka_catukka(source)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(5,50,200))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(508,708)))
        self.assertEqual(x['segments'][0]['id'],'jat4.1#s508')
        self.assertEqual(x['segments'][0]['bjt_anchor'],'kn-jat/80-2')
        self.assertEqual(x['segments'][-1]['id'],'jat4.50#s707')
        self.assertEqual(x['segments'][-1]['bjt_anchor'],'kn-jat/101-5')
        self.assertEqual(x['recitation_markers_excluded'],6)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_catukka_reject_wrong_translation_and_trailing_heading(self):
        from ingest_jataka import build_jataka_catukka
        for p,i,text in [(80,2,'509. wrong'),(80,6,'2. wrong'),(90,3,'602. wrong'),(101,12,'708. wrong')]:
            b=json.loads(read_raw('kn-jat.json'));b['pages'][p]['sinh']['entries'][i]['text']=text
            if (p,i)==(101,12):b['pages'][p]['pali']['entries'][i]['text']='708. wrong'
            with self.assertRaises(ValueError):build_jataka_catukka(json.dumps(b,ensure_ascii=False).encode())

    def test_panca_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_panca
        raw=read_raw('kn-jat-5.json');b=json.loads(raw);x=build_jataka_panca(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(3,25,140))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(708,848)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[5,8,5,10,5,5,5,6,5,5,5,5,5,5,5,5,5,5,5,5,6,7,5,7,6])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat5.1#s708','kn-jat-5/0-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat5.25#s847','kn-jat-5/13-8'))
        self.assertEqual(x['recitation_markers_excluded'],3)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_panca_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_panca
        for lang,p,i,text in [('sinh',0,2,'709. wrong'),('sinh',0,7,'2. wrong'),('pali',14,0,'7. wrong'),('pali',13,15,'848. wrong')]:
            b=json.loads(read_raw('kn-jat-5.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_panca(json.dumps(b,ensure_ascii=False).encode())

    def test_chakka_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_chakka
        raw=read_raw('kn-jat-5.json');b=json.loads(raw);x=build_jataka_chakka(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(2,20,140))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(848,988)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[7,6,6,6,8,6,18,7,6,6,6,6,6,8,6,7,7,6,6,6])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat6.1#s848','kn-jat-5/14-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat6.20#s987','kn-jat-5/28-5'))
        self.assertEqual(x['recitation_markers_excluded'],3)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_chakka_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_chakka
        for lang,p,i,text in [('sinh',14,2,'849. wrong'),('sinh',14,9,'2. wrong'),('pali',29,0,'8. wrong'),('pali',28,12,'988. wrong')]:
            b=json.loads(read_raw('kn-jat-5.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_chakka(json.dumps(b,ensure_ascii=False).encode())

    def test_satta_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_satta
        raw=read_raw('kn-jat-5.json');b=json.loads(raw);x=build_jataka_satta(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(2,21,159))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(988,1147)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[7,7,7,7,10,7,7,7,7,8,7,7,8,7,9,7,7,7,7,12,7])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat7.1#s988','kn-jat-5/29-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat7.21#s1146','kn-jat-5/47-1'))
        self.assertEqual(x['recitation_markers_excluded'],3)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_satta_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_satta
        for lang,p,i,text in [('sinh',29,2,'989. wrong'),('sinh',29,9,'2. wrong'),('pali',48,0,'9. wrong'),('pali',47,8,'1147. wrong')]:
            b=json.loads(read_raw('kn-jat-5.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_satta(json.dumps(b,ensure_ascii=False).encode())

    def test_attha_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_attha
        raw=read_raw('kn-jat-5.json');b=json.loads(raw);x=build_jataka_attha(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,10,95))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1147,1242)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[9,8,9,9,9,15,9,8,11,8])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat8.1#s1147','kn-jat-5/48-1'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat8.10#s1241','kn-jat-5/58-3'))
        self.assertEqual(x['recitation_markers_excluded'],1)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_attha_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_attha
        for lang,p,i,text in [('sinh',48,1,'1148. wrong'),('sinh',49,2,'2. wrong'),('pali',59,0,'10. wrong'),('pali',58,7,'1242. wrong')]:
            b=json.loads(read_raw('kn-jat-5.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_attha(json.dumps(b,ensure_ascii=False).encode())

    def test_nava_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_nava
        raw=read_raw('kn-jat-5.json');b=json.loads(raw);x=build_jataka_nava(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,12,113))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1242,1355)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[9,10,10,10,9,11,9,9,9,9,9,9])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat9.1#s1242','kn-jat-5/59-1'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat9.12#s1354','kn-jat-5/70-6'))
        self.assertEqual(x['recitation_markers_excluded'],1)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_nava_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_nava
        for lang,p,i,text in [('sinh',59,1,'1243. wrong'),('sinh',59,10,'2. wrong'),('pali',71,0,'11. wrong'),('pali',70,10,'1355. wrong')]:
            b=json.loads(read_raw('kn-jat-5.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_nava(json.dumps(b,ensure_ascii=False).encode())

    def test_dasa_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_dasa
        raw=read_raw('kn-jat-5.json');b=json.loads(raw);x=build_jataka_dasa(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,16,177))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1355,1532)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[9, 13, 14, 10, 13, 10, 10, 10, 12, 11, 10, 10, 10, 10, 10, 15])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat10.1#s1355','kn-jat-5/71-1'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat10.16#s1531','kn-jat-5/90-9'))
        self.assertEqual(x['recitation_markers_excluded'],1)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_dasa_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_dasa
        for lang,p,i,text in [('sinh',71,1,'1356. wrong'),('sinh',71,10,'2. wrong'),('pali',71,0,'11. wrong'),('pali',90,13,'1532. wrong')]:
            b=json.loads(read_raw('kn-jat-5.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_dasa(json.dumps(b,ensure_ascii=False).encode())

    def test_ekadasa_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_ekadasa
        raw=read_raw('kn-jat-11.json');b=json.loads(raw);x=build_jataka_ekadasa(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,9,118))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1532,1650)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[12, 13, 11, 22, 12, 11, 13, 11, 13])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat11.1#s1532','kn-jat-11/0-1'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat11.9#s1649','kn-jat-11/11-4'))
        self.assertEqual(x['recitation_markers_excluded'],1)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_ekadasa_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_ekadasa
        for lang,p,i,text in [('sinh',0,1,'1533. wrong'),('sinh',8,3,'1613 wrong'),('sinh',10,5,'1638.wrong'),('sinh',0,13,'2. wrong'),('pali',12,0,'13. wrong'),('pali',11,8,'1650. wrong')]:
            b=json.loads(read_raw('kn-jat-11.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_ekadasa(json.dumps(b,ensure_ascii=False).encode())

    def test_dvadasa_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_dvadasa
        raw=read_raw('kn-jat-11.json');b=json.loads(raw);x=build_jataka_dvadasa(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,10,132))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1650,1782)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[12, 12, 12, 12, 12, 12, 21, 12, 15, 12])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat12.1#s1650','kn-jat-11/12-1'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat12.10#s1781','kn-jat-11/26-1'))
        self.assertEqual(x['recitation_markers_excluded'],1)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_dvadasa_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_dvadasa
        for lang,p,i,text in [('sinh',12,1,'1651. wrong'),('sinh',17,12,'1704.wrong'),('sinh',13,4,'2. wrong'),('pali',27,0,'14. wrong'),('pali',26,5,'1782. wrong')]:
            b=json.loads(read_raw('kn-jat-11.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_dvadasa(json.dumps(b,ensure_ascii=False).encode())

    def test_terasa_preserves_variable_native_verse_counts(self):
        from ingest_jataka import build_jataka_terasa
        raw=read_raw('kn-jat-11.json');b=json.loads(raw);x=build_jataka_terasa(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,10,151))
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(1782,1933)))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[13, 13, 13, 14, 13, 16, 21, 13, 17, 18])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat13.1#s1782','kn-jat-11/27-1'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat13.10#s1932','kn-jat-11/43-5'))
        self.assertEqual(x['recitation_markers_excluded'],1)
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',row)

    def test_terasa_reject_shifted_translation_heading_and_next_boundary(self):
        from ingest_jataka import build_jataka_terasa
        for lang,p,i,text in [('sinh',27,1,'1783. wrong'),('sinh',28,6,'2. wrong'),('pali',44,0,'15. wrong'),('pali',43,9,'1933. wrong')]:
            b=json.loads(read_raw('kn-jat-11.json'));b['pages'][p][lang]['entries'][i]['text']=text
            with self.assertRaises(ValueError):build_jataka_terasa(json.dumps(b,ensure_ascii=False).encode())

    def test_pakinnaka_preserves_native_range_and_missing_punctuation(self):
        from ingest_jataka import build_jataka_pakinnaka
        raw=read_raw('kn-jat-11.json');b=json.loads(raw);x=build_jataka_pakinnaka(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,13,285))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[17,26,18,16,24,25,16,17,20,23,20,43,20])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat14.1#s1933','kn-jat-11/44-1'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat14.13#s2218','kn-jat-11/73-8'))
        self.assertEqual(x['range_receipts'],1)
        numbers=[]
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            numbers.extend(range(row['native_verse_number'],row.get('native_verse_end',row['native_verse_number'])+1))
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            if row['native_verse_number']==2155:
                self.assertEqual(row['source_entries'],{'pali':[{'page_idx':68,'entry_idx':0},{'page_idx':68,'entry_idx':1}],'sinhala':[{'page_idx':68,'entry_idx':0}]})
                self.assertEqual(row['bjt_anchor_end'],'kn-jat-11/68-1')
                self.assertEqual(row['pali'],'\n'.join(z['text'] for z in b['pages'][68]['pali']['entries'][:2]))
            else:
                self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text'])
                self.assertNotIn('source_entries',row)
        self.assertEqual(numbers,list(range(1933,2219)))

    def test_pakinnaka_rejects_split_range_shifted_numbers_and_wrong_headings(self):
        from ingest_jataka import build_jataka_pakinnaka
        for lang,p,i in [('sinh',68,0),('sinh',68,1),('sinh',61,0),('sinh',45,6),('pali',73,10),('pali',44,0)]:
            b=json.loads(read_raw('kn-jat-11.json'));b['pages'][p][lang]['entries'][i]['text']='1933. wrong'
            with self.assertRaises(ValueError):build_jataka_pakinnaka(json.dumps(b,ensure_ascii=False).encode())

    def test_visati_opening_headings_native_numbering_and_range(self):
        from ingest_jataka import build_jataka_visati
        raw=read_raw('kn-jat-15.json');b=json.loads(raw);x=build_jataka_visati(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,14,384))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[23,28,32,21,29,26,27,25,29,43,30,22,25,24])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat15.1#s2328','kn-jat-15/0-6'))
        self.assertEqual(x['suttas'][0]['heading_anchor'],'kn-jat-15/0-5')
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat15.14#s2712','kn-jat-15/42-7'))
        self.assertEqual(x['range_receipts'],1)
        numbers=[]
        for row in x['segments']:
            p,i=row['source_page'],row['source_entry']
            numbers.extend(range(row['native_verse_number'],row.get('native_verse_end',row['native_verse_number'])+1))
            self.assertEqual(row['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            if row['native_verse_number']==2578:
                self.assertEqual(row['source_entries'],{'pali':[{'page_idx':27,'entry_idx':8},{'page_idx':27,'entry_idx':9}],'sinhala':[{'page_idx':27,'entry_idx':8}]})
                self.assertEqual(row['bjt_anchor_end'],'kn-jat-15/27-9')
                self.assertEqual(row['pali'],'\n'.join(z['text'] for z in b['pages'][27]['pali']['entries'][8:10]))
            else:
                self.assertEqual(row['pali'],b['pages'][p]['pali']['entries'][i]['text']);self.assertNotIn('source_entries',row)
        self.assertEqual(numbers,list(range(2328,2713)))

    def test_visati_rejects_opening_shift_range_split_and_next_boundary(self):
        from ingest_jataka import build_jataka_visati
        for lang,p,i in [('sinh',27,8),('sinh',27,9),('sinh',0,5),('pali',0,4),('pali',43,0),('pali',42,9)]:
            b=json.loads(read_raw('kn-jat-15.json'));b['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_visati(json.dumps(b,ensure_ascii=False).encode())

    def test_timsati_exact_opening_headings_and_native_stanzas(self):
        from ingest_jataka import build_jataka_timsati
        raw=read_raw('kn-jat-15.json');b=json.loads(raw);x=build_jataka_timsati(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,10,368))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[32,31,33,41,40,45,34,39,35,38])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat16.1#s2713','kn-jat-15/43-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat16.10#s3080','kn-jat-15/81-6'))
        self.assertEqual(x['range_receipts'],0)
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(2713,3081)))
        for r in x['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',r)

    def test_timsati_rejects_shifted_number_or_boundary(self):
        from ingest_jataka import build_jataka_timsati
        for lang,p,i in [('sinh',43,2),('pali',43,0),('sinh',43,1),('pali',82,0),('pali',81,8)]:
            b=json.loads(read_raw('kn-jat-15.json'));b['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_timsati(json.dumps(b,ensure_ascii=False).encode())

    def test_cattalisa_exact_opening_headings_and_native_stanzas(self):
        from ingest_jataka import build_jataka_cattalisa
        raw=read_raw('kn-jat-15.json');b=json.loads(raw);x=build_jataka_cattalisa(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,5,245))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[49,45,48,52,51])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat17.1#s3081','kn-jat-15/82-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat17.5#s3325','kn-jat-15/107-7'))
        self.assertEqual(x['range_receipts'],0)
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(3081,3326)))
        for r in x['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',r)

    def test_cattalisa_rejects_shifted_number_or_boundary(self):
        from ingest_jataka import build_jataka_cattalisa
        for lang,p,i in [('sinh',82,2),('pali',82,0),('sinh',82,1),('pali',107,9),('pali',86,4)]:
            b=json.loads(read_raw('kn-jat-15.json'));b['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_cattalisa(json.dumps(b,ensure_ascii=False).encode())

    def test_cattalisa_verified_scope_and_full_lexical_target_scan(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text(encoding='utf-8'))
        bucket=report['collections']['jat-17']
        self.assertEqual(bucket['receipt_count'],245)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*245)
        self.assertEqual(bucket['lexical_mentions'],133)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],18)
        self.assertEqual(bucket['semantic']['distinct_directed_triples'],14)
        self.assertEqual(bucket['semantic']['distinct_supporting_verses'],15)
        self.assertEqual(bucket['verified_edges'],401)
        self.assertEqual(report['integrity_audit']['status'],'passed')
        self.assertEqual(report['integrity_audit']['receipt_anchors_checked'],17355+77+23+55+123+59+151+130+112)

    def test_pannasa_exact_three_story_native_stanzas(self):
        from ingest_jataka import build_jataka_pannasa
        raw=read_raw('kn-jat-18.json');b=json.loads(raw);x=build_jataka_pannasa(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,3,182))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[56,67,59])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat18.1#s3326','kn-jat-18/0-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat18.3#s3507','kn-jat-18/20-5'))
        self.assertEqual(x['range_receipts'],0)
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(3326,3508)))
        for r in x['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',r)

    def test_pannasa_rejects_heading_mismatch_or_adjacent_chapter(self):
        from ingest_jataka import build_jataka_pannasa
        for lang,p,i in [('sinh',0,2),('pali',0,0),('sinh',6,6),('pali',20,7),('pali',14,3),('sinh',21,0)]:
            b=json.loads(read_raw('kn-jat-18.json'));b['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_pannasa(json.dumps(b,ensure_ascii=False).encode())

    def test_pannasa_verified_scope_and_full_74_target_scan(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text(encoding='utf-8'))
        bucket=report['collections']['jat-18']
        self.assertEqual(bucket['receipt_count'],182)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*182)
        self.assertEqual(bucket['lexical_mentions'],122)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],16)
        self.assertEqual(bucket['semantic']['distinct_directed_triples'],9)
        self.assertEqual(bucket['semantic']['distinct_supporting_verses'],16)
        self.assertEqual(bucket['verified_edges'],323)
        self.assertEqual(bucket['needs_review_edges'],200)
        self.assertEqual(report['integrity_audit']['status'],'passed')
        self.assertEqual(report['integrity_audit']['receipt_anchors_checked'],17355+77+23+55+123+59+151+130+112)

    def test_satthi_exact_two_story_native_stanzas(self):
        from ingest_jataka import build_jataka_satthi
        raw=read_raw('kn-jat-18.json');b=json.loads(raw);x=build_jataka_satthi(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,2,133))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[67,66])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat19.1#s3508','kn-jat-18/21-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat19.2#s3640','kn-jat-18/33-6'))
        self.assertEqual(x['range_receipts'],0)
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(3508,3641)))
        for r in x['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',r)

    def test_satthi_rejects_heading_mismatch_or_adjacent_chapter(self):
        from ingest_jataka import build_jataka_satthi
        for lang,p,i in [('sinh',21,2),('pali',21,0),('sinh',27,3),('pali',33,8),('pali',33,7),('sinh',34,0)]:
            b=json.loads(read_raw('kn-jat-18.json'));b['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_satthi(json.dumps(b,ensure_ascii=False).encode())


    def test_satthi_verified_scope_and_full_84_target_scan(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text(encoding='utf-8'))
        bucket=report['collections']['jat-19']
        self.assertEqual(bucket['receipt_count'],133)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*133)
        self.assertEqual(bucket['lexical_mentions'],56)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],11)
        self.assertEqual(bucket['semantic']['distinct_directed_triples'],11)
        self.assertEqual(bucket['semantic']['distinct_supporting_verses'],7)
        self.assertEqual(bucket['verified_edges'],202)
        self.assertEqual(bucket['needs_review_edges'],105)
        self.assertEqual(report['integrity_audit']['status'],'passed')
        self.assertEqual(report['integrity_audit']['receipt_anchors_checked'],17355+77+23+55+123+59+151+130+112)

    def test_sattati_exact_two_story_native_stanzas(self):
        from ingest_jataka import build_jataka_sattati
        raw=read_raw('kn-jat-18.json');b=json.loads(raw);x=build_jataka_sattati(raw)
        self.assertEqual((len(x['chapters']),len(x['suttas']),len(x['segments'])),(1,2,184))
        self.assertEqual([s['segment_count'] for s in x['suttas']],[92,92])
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat20.1#s3641','kn-jat-18/34-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat20.2#s3824','kn-jat-18/51-6'))
        self.assertEqual(x['range_receipts'],0)
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(3641,3825)))
        for r in x['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],b['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],b['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',r)

    def test_sattati_rejects_heading_mismatch_or_adjacent_chapter(self):
        from ingest_jataka import build_jataka_sattati
        for lang,p,i in [('sinh',34,2),('pali',34,0),('sinh',42,9),('sinh',43,0),('pali',51,8),('pali',51,7),('sinh',52,0)]:
            b=json.loads(read_raw('kn-jat-18.json'));b['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_sattati(json.dumps(b,ensure_ascii=False).encode())


    def test_sattati_verified_scope_and_full_84_target_scan(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text(encoding='utf-8'))
        bucket=report['collections']['jat-20']
        self.assertEqual(bucket['receipt_count'],184)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*184)
        self.assertEqual(bucket['lexical_mentions'],59)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],13)
        self.assertEqual(bucket['semantic']['distinct_directed_triples'],11)
        self.assertEqual(bucket['semantic']['distinct_supporting_verses'],13)
        self.assertEqual(bucket['verified_edges'],258)
        self.assertEqual(bucket['needs_review_edges'],164)
        self.assertEqual(report['integrity_audit']['status'],'passed')
        self.assertEqual(report['integrity_audit']['receipt_anchors_checked'],17355+77+23+55+123+59+151+130+112)
        graph=json.loads((root/'graph/verified_graph.json').read_text(encoding='utf-8'))
        endpoints={n['id']:n for n in graph['nodes']}
        for key in ['parental_care','parental_neglect']:
            self.assertEqual(endpoints[key]['node_tier'],'contextual_phrase')
        edges=[e for e in graph['edges'] if e['sutta_ref']=='jat20.2#s3817']
        self.assertTrue(any((e['source_id'],e['relation_type'],e['target_id'])==('parental_care','leads_to','gladness') for e in edges))
        self.assertFalse(any(e['target_id']=='pamada' or e['source_id']=='pamada' for e in edges))
        merit=[e for e in graph['edges'] if e['sutta_ref']=='jat20.2#s3783' and e['relation_type'] not in ('part_of','mentions')]
        self.assertEqual([(e['source_id'],e['relation_type'],e['target_id']) for e in merit],[('parental_care','described_as','punna')])

    def test_asiti_opening_exact_scope_and_native_punctuation(self):
        from ingest_jataka import build_jataka_asiti_opening
        raw=read_raw('kn-jat-18.json');book=json.loads(raw);x=build_jataka_asiti_opening(raw)
        self.assertEqual([s['segment_count'] for s in x['suttas']],[88,103,98])
        self.assertEqual([r['native_verse_number'] for r in x['segments']],list(range(3825,4114)))
        self.assertEqual((x['segments'][0]['id'],x['segments'][0]['bjt_anchor']),('jat21.1#s3825','kn-jat-18/52-2'))
        self.assertEqual((x['segments'][-1]['id'],x['segments'][-1]['bjt_anchor']),('jat21.3#s4113','kn-jat-18/80-4'))
        for r in x['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],book['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',r)
        self.assertTrue(next(r['sinhala'] for r in x['segments'] if r['native_verse_number']==3941).startswith('3941 '))
        for lang,p,i in [('sinh',61,8),('pali',52,0),('sinh',68,9),('sinh',80,6)]:
            bad=json.loads(raw);bad['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_asiti_opening(json.dumps(bad,ensure_ascii=False).encode())

    def test_asiti_opening_verified_scope(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text(encoding='utf-8'))
        bucket=report['collections']['jat-21']
        self.assertEqual(bucket['receipt_count'],289)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*289)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],9)
        self.assertEqual(bucket['semantic']['distinct_directed_triples'],9)
        self.assertEqual(report['integrity_audit']['status'],'passed')
        graph=json.loads((root/'graph/verified_graph.json').read_text(encoding='utf-8'))
        edges=[e for e in graph['edges'] if e['sutta_ref']=='jat21.3#s4108' and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual([(e['source_id'],e['relation_type'],e['target_id']) for e in edges],[('hiri','restrains','akusala')])
        self.assertTrue(edges[0]['editorial_conditions'])

    def test_asiti_closing_exact_mixed_rows(self):
        from ingest_jataka import build_jataka_asiti_closing
        raw=read_raw('kn-jat-18.json');book=json.loads(raw);x=build_jataka_asiti_closing(raw)
        self.assertEqual([s['segment_count'] for s in x['suttas']],[103,124])
        self.assertEqual([r['native_verse_number'] for r in x['segments'] if 'native_verse_number' in r],list(range(4114,4320)))
        self.assertEqual(x['prose_rows'],21)
        self.assertEqual(x['segments'][0]['id'],'jat210.4#s18007')
        for r in x['segments']:
            p,i=r['source_page'],r['source_entry']
            self.assertEqual(r['pali'],book['pages'][p]['pali']['entries'][i]['text'])
            self.assertEqual(r['sinhala'],book['pages'][p]['sinh']['entries'][i]['text'])
            self.assertNotIn('source_entries',r)
        for lang,p,i in [('sinh',84,2),('pali',80,6),('sinh',96,8),('sinh',111,3)]:
            bad=json.loads(raw);bad['pages'][p][lang]['entries'][i]['text']='9999. wrong'
            with self.assertRaises(ValueError):build_jataka_asiti_closing(json.dumps(bad,ensure_ascii=False).encode())

    def test_asiti_closing_verified_scope(self):
        root=Path(__file__).resolve().parents[1]
        report=json.loads((root/'graph/verification_report.json').read_text(encoding='utf-8'))
        bucket=report['collections']['jat-21-closing']
        self.assertEqual(bucket['receipt_count'],227)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*227)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],11)
        self.assertEqual(bucket['semantic']['distinct_directed_triples'],11)
        self.assertEqual(report['integrity_audit']['status'],'passed')
        graph=json.loads((root/'graph/verified_graph.json').read_text(encoding='utf-8'))
        edges=[e for e in graph['edges'] if e['sutta_ref']=='jat210.5#s4312' and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual([(e['source_id'],e['relation_type'],e['target_id']) for e in edges],[('kusala','leads_to','good_destiny')])
        self.assertTrue(edges[0]['editorial_conditions'])

    def test_mahanipata_temiya_exact_scope(self):
        from ingest_jataka import build_jataka_maha_temiya
        raw=read_raw('kn-jat-22.json'); source=json.loads(raw)
        index=build_jataka_maha_temiya(raw)
        self.assertEqual((len(index['chapters']),len(index['suttas']),len(index['segments'])),(1,1,122))
        self.assertEqual([r['native_verse_number'] for r in index['segments']],list(range(4320,4442)))
        self.assertEqual(index['segments'][0]['bjt_anchor'],'kn-jat-22/0-7')
        self.assertEqual(index['segments'][-1]['bjt_anchor'],'kn-jat-22/10-10')
        for r in index['segments']:
            self.assertEqual(r['pali'],source['pages'][r['source_page']]['pali']['entries'][r['source_entry']]['text'])
            self.assertEqual(r['sinhala'],source['pages'][r['source_page']]['sinh']['entries'][r['source_entry']]['text'])
        for page,entry in ((0,5),(0,6),(0,7),(10,10),(10,11),(11,0)):
            b=json.loads(raw);b['pages'][page]['sinh']['entries'][entry]['text']='Wrong'
            with self.assertRaises(ValueError):build_jataka_maha_temiya(json.dumps(b,ensure_ascii=False).encode())
        report=json.loads((Path(__file__).resolve().parents[1]/'graph/verification_report.json').read_text())
        graph=json.loads((Path(__file__).resolve().parents[1]/'graph/verified_graph.json').read_text())
        bucket=report['collections']['jat-22']
        self.assertEqual(bucket['receipt_count'],122)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*122)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],8)
        self.assertEqual(bucket['semantic']['distinct_supporting_verses'],7)
        rows={r['id']:r for r in index['segments']}
        semantic=[e for e in graph['edges'] if e['sutta_ref'] in rows and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(len(semantic),8)
        self.assertNotIn('jat22.1#s4358',{e['sutta_ref'] for e in semantic})
        for e in semantic:
            row=rows[e['sutta_ref']]
            self.assertEqual(e['status'],'verified')
            self.assertEqual(e['evidence_quote_pali'],row['pali'])
            self.assertEqual(e['evidence_quote_sinhala'],row['sinhala'])
            self.assertTrue(e['editorial_conditions'])

    def test_mahanipata_mahajanaka_exact_ranges_and_semantics(self):
        from ingest_jataka import build_jataka_maha_mahajanaka
        from source_ranges import verify_source_ranges
        raw=read_raw('kn-jat-22.json'); source=json.loads(raw)
        index=build_jataka_maha_mahajanaka(raw)
        self.assertEqual((len(index['chapters']),len(index['suttas']),len(index['segments']),index['gatha_rows'],index['range_receipts']),(1,1,151,176,25))
        self.assertEqual([v for r in index['segments'] for v in range(r['native_verse_number'],r.get('native_verse_end',r['native_verse_number'])+1)],list(range(4442,4618)))
        self.assertEqual(index['segments'][0]['bjt_anchor'],'kn-jat-22/11-1')
        self.assertEqual(index['segments'][-1]['bjt_anchor'],'kn-jat-22/26-6')
        self.assertEqual(index['segments'][-1]['bjt_anchor_end'],'kn-jat-22/26-7')
        verify_source_ranges(source,index['segments'])
        refs={r['id']:r for r in index['segments']}
        self.assertNotIn('jat220.2#s4491',refs)
        self.assertEqual(refs['jat220.2#s4449']['sinhala'],source['pages'][11]['sinh']['entries'][8]['text'])
        for page,entry,new in ((11,0,'Wrong'),(11,8,'4448. Wrong'),(15,4,'4490-4492. Wrong'),(15,5,'4491. Invented translation'),(26,8,'Wrong'),(27,0,'Wrong')):
            b=json.loads(raw);b['pages'][page]['sinh']['entries'][entry]['text']=new
            with self.assertRaises(ValueError):build_jataka_maha_mahajanaka(json.dumps(b,ensure_ascii=False).encode())
        report=json.loads((Path(__file__).resolve().parents[1]/'graph/verification_report.json').read_text())
        graph=json.loads((Path(__file__).resolve().parents[1]/'graph/verified_graph.json').read_text())
        bucket=report['collections']['jat-22-2'];self.assertEqual(bucket['receipt_count'],151)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*151)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],9)
        self.assertEqual(bucket['semantic']['distinct_supporting_verses'],7)
        claims=[e for e in graph['edges'] if e['sutta_ref'] in refs and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(len(claims),9)
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        for v,t in ((4489,'wheel'),(4555,'sangha'),(4556,'sangha'),(4492,'jati'),(4525,'jati'),(4484,'citta'),(4593,'citta')):
            self.assertNotIn((f'jat220.2#s{v}',t),accepted)
        for e in claims:
            self.assertEqual(e['evidence_quote_pali'],refs[e['sutta_ref']]['pali'])
            self.assertEqual(e['evidence_quote_sinhala'],refs[e['sutta_ref']]['sinhala'])
            self.assertTrue(e['editorial_conditions'])

    def test_mahanipata_sama_exact_scope_and_claims(self):
        from ingest_jataka import build_jataka_maha_sama
        raw=read_raw('kn-jat-22.json');source=json.loads(raw)
        index=build_jataka_maha_sama(raw)
        self.assertEqual((len(index['chapters']),len(index['suttas']),len(index['segments']),index['gatha_rows'],index['range_receipts']),(1,1,125,125,0))
        self.assertEqual([r['native_verse_number'] for r in index['segments']],list(range(4618,4743)))
        self.assertEqual(index['segments'][0]['bjt_anchor'],'kn-jat-22/27-1')
        self.assertEqual(index['segments'][-1]['bjt_anchor'],'kn-jat-22/38-5')
        for r in index['segments']:
            self.assertEqual(r['pali'],source['pages'][r['source_page']]['pali']['entries'][r['source_entry']]['text'])
            self.assertEqual(r['sinhala'],source['pages'][r['source_page']]['sinh']['entries'][r['source_entry']]['text'])
            self.assertNotIn('source_entries',r)
        refs={r['id']:r for r in index['segments']}
        self.assertTrue(refs['jat221.3#s4632']['sinhala'].startswith('4632 '))
        for page,entry,new in ((27,0,'Wrong'),(28,5,'4634 Wrong'),(38,6,'Wrong'),(38,7,'Wrong')):
            b=json.loads(raw);b['pages'][page]['sinh']['entries'][entry]['text']=new
            with self.assertRaises(ValueError):build_jataka_maha_sama(json.dumps(b,ensure_ascii=False).encode())
        report=json.loads((Path(__file__).resolve().parents[1]/'graph/verification_report.json').read_text())
        graph=json.loads((Path(__file__).resolve().parents[1]/'graph/verified_graph.json').read_text())
        bucket=report['collections']['jat-22-3'];self.assertEqual(bucket['receipt_count'],125)
        self.assertEqual(bucket['mention_telemetry']['canonical_targets_scanned'],281)
        self.assertEqual(bucket['mention_telemetry']['canonical_record_target_pairs'],281*125)
        self.assertEqual(bucket['lexical_mentions'],45)
        self.assertEqual(bucket['semantic']['edges_with_receipts'],11)
        self.assertEqual(bucket['semantic']['distinct_supporting_verses'],8)
        claims=[e for e in graph['edges'] if e['sutta_ref'] in refs and e['relation_type'] not in ('mentions','part_of')]
        self.assertEqual(len(claims),11)
        for e in claims:
            self.assertEqual(e['status'],'verified')
            self.assertEqual(e['evidence_quote_pali'],refs[e['sutta_ref']]['pali'])
            self.assertEqual(e['evidence_quote_sinhala'],refs[e['sutta_ref']]['sinhala'])
            self.assertTrue(e['editorial_conditions'])
        triples={(e['sutta_ref'],e['source_id'],e['relation_type'],e['target_id']) for e in claims}
        self.assertIn(('jat221.3#s4632','kodha','conditions','harm'),triples)
        self.assertIn(('jat221.3#s4632','lobha','conditions','harm'),triples)
        self.assertIn(('jat221.3#s4741','practising_dhamma','leads_to','sukha'),triples)
        self.assertNotIn(('jat221.3#s4632','harm','conditions','kodha'),triples)
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        self.assertNotIn(('jat221.3#s4675','pandita'),accepted)
        self.assertNotIn(('jat221.3#s4679','dhamma'),accepted)
