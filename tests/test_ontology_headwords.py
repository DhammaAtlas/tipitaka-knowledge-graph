"""No guessed doctrinal edges, no duplicate promoted entity IDs, no invented synonyms."""
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from extract_graph import CANONICAL_TERMS, TERMS, mention_sides
from ontology_headwords import EXACT_FORMS, NEW_LABELS, SENSE_OVERLAP, PHRASE_FORMS
from packs import PACKS, CANONICAL_PROMOTIONS

class OntologyHeadwordTest(unittest.TestCase):
    def test_exact_forms_every_pack_even_legacy_dhp(self):
        for pack in PACKS:
            for key in EXACT_FORMS:
                a,b=EXACT_FORMS[key]
                if key in PHRASE_FORMS: a,b=tuple((' '.join(forms[0]),) for forms in PHRASE_FORMS[key])
                self.assertEqual(mention_sides(pack.adapter,{'id':'fixture','pali':a[0],'sinhala':b[0]},key),(True,True))
                self.assertEqual(mention_sides(pack.adapter,{'id':'fixture','pali':a[0],'sinhala':''},key),(True,False))
                self.assertEqual(mention_sides(pack.adapter,{'id':'fixture','pali':'','sinhala':b[0]},key),(False,True))
        self.assertEqual(len(CANONICAL_TERMS),281)
        from test_ontology_tenth import IDS
        from test_ontology_eleventh import IDS as ELEVENTH_IDS
        from test_ontology_twelfth import IDS as TWELFTH_IDS
        from test_ontology_thirteenth import IDS as THIRTEENTH_IDS
        from test_ontology_fourteenth import IDS as FOURTEENTH_IDS
        from test_ontology_fifteenth import IDS as FIFTEENTH_IDS
        from test_ontology_seventeenth import IDS as SEVENTEENTH_IDS
        from test_ontology_sixteenth import IDS as SIXTEENTH_IDS
        from test_ontology_eighteenth import IDS as EIGHTEENTH_IDS
        from test_ontology_nineteenth import IDS as NINETEENTH_IDS
        self.assertEqual(set(NEW_LABELS)-__import__('test_ontology_twentieth').IDS-NINETEENTH_IDS-EIGHTEENTH_IDS-SEVENTEENTH_IDS-SIXTEENTH_IDS-IDS-ELEVENTH_IDS-TWELFTH_IDS-THIRTEENTH_IDS-FOURTEENTH_IDS-FIFTEENTH_IDS,{'rupa','sanna','upekkha','kamacchanda','sloth_torpor','restlessness_remorse','right_view','wrong_view','right_intention','awakening_factors','noble_truths','eightfold_path','fetters','karuna','mudita','hiri','ottappa','piti','passaddhi','clear_comprehension','asava','vimutti','right_speech','identity_view','attachment_to_rites','conceit','sensual_lust','restlessness','mindfulness_foundations','bases_of_spiritual_power','emptiness','signlessness','right_endeavour','five_aggregates','renunciation','insight','calm_meditation','disenchantment','dispassion','latent_tendencies','analytical_knowledges','body_mindfulness','origin_suffering','cessation_suffering','dependent_origination','five_faculties','five_powers','five_hindrances','stream_entry','once_returning','good_friendship','training_precepts','higher_virtue','higher_mind'}|{'contentment', 'immeasurables', 'learnedness', 'unwholesome_roots', 'anottappa', 'uposatha_observance', 'wholesome_roots', 'determination', 'patimokkha', 'generosity', 'ahirika', 'gratitude'}|{'craving_for_becoming', 'spiritual_urgency', 'knowledge_vision', 'craving_non_becoming', 'wise_attention', 'seclusion', 'unwise_attention', 'mental_proliferation', 'non_proliferation', 'brahmavihara', 'ending_taints', 'sensual_craving'}|{'restraint', 'rebirth', 'true_teaching', 'liberation_knowledge', 'nonclinging', 'awakening', 'noble_disciple', 'purification', 'full_understanding', 'liberation_mind', 'direct_knowledge', 'liberation_wisdom'})
        self.assertEqual(set(EXACT_FORMS)-set(NEW_LABELS),{'consciousness','name_form','sense_bases','clinging','energy','ill_will','doubt','patience','i_am_conceit','mindfulness_of_breath','non_returning','unconditioned','miserliness'})
        self.assertTrue(all(key in CANONICAL_PROMOTIONS for key in set(EXACT_FORMS)-set(NEW_LABELS)))

    def test_exact_headwords_do_not_match_unreviewed_compounds_or_glosses(self):
        for pack in PACKS:
            for key,pa,si,expected in [
              ('kamacchanda','කාම','කාමච්ඡන්දය',(False,True)),
              ('kamacchanda','අභිජ්ඣා','කාමච්ඡන්දය',(False,True)),
              ('sanna','අසඤ්ඤී','සංඥාව',(False,True)),
              ('rupa','නාමරූපං','රූපය',(False,True)),
              ('upekkha','උපෙක්ඛති','උපේක්ෂාව',(False,True)),
              ('ill_will','බ්යාපාදස්ස','ව්‍යාපාදය',(True,True)),
              ('energy','විරියං','වීර්‍ය්‍යය',(True,True)),
              ('restlessness_remorse','උද්ධච්චං','උද්ධච්චකුක්කුච්චය',(False,True)),
              ('right_view','සම්මාදිට්ඨිකා','අවිපරීත',(True,False)),
              ('noble_truths','චත්තාරි','සතර ආර්ය සත්යයෝ',(False,True)),
              ('eightfold_path','අට්ඨඞ්ගිකො','අරීඅටඟි මඟ',(False,True)),
              ('awakening_factors','බොජ්ඣඞ්ගා','බෝධ්යඞ්ග සත',(False,True)),
              ('mudita','මුදිතො','මුදිත',(False,False)),
              ('ottappa','ඔත්තප්පී','බිය',(True,False)),
              ('right_speech','වාචං','යහපත් වචන',(False,True)),
              ('asava','ආසවා','මත්පැන්',(True,False)),
              ('passaddhi','පස්සද්ධි','සංහිඳීම',(True,True)),
              ('sensual_lust','කාමච්ඡන්දො','කාමරාගය',(False,True)),
              ('conceit','අස්මිමානො','මානය',(False,True)),
              ('i_am_conceit','මානං','අස්මිමානය',(False,True)),
              ('restlessness','උද්ධච්චකුක්කුච්චං','උද්ධච්ච',(False,True)),
              ('emptiness','සුඤ්ඤතං','ශුන්යත',(False,True)),
              ('signlessness','අනිමිත්තමනඤ්ඤාතං','අනිමිත්ත',(False,True)),
              ('right_endeavour','සම්මාවායාමො','සම්යක් ප්රධාන',(False,True)),
            ]:
                self.assertEqual(mention_sides(pack.adapter,{'id':'fixture','pali':pa,'sinhala':si},key),expected,(pack.id,key))

    def test_real_receipts_and_quarantine(self):
        graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        held=json.loads((ROOT/'graph/needs_review.json').read_text())
        candidates={('dhp148','rupa'),('ud8.9#s04','sanna'),('ud1.1#s02','consciousness'),('ud1.1#s02','name_form'),('ud1.1#s02','sense_bases'),('ud1.1#s02','clinging'),('dhp112','energy'),('snp1.3#s39','upekkha'),('snp5.14#s02','kamacchanda'),('ud4.1#s16','ill_will'),('iti111#s04','doubt'),('iti111#s04','sloth_torpor'),('iti111#s04','restlessness_remorse'),('dhp319','right_view'),('dhp318','wrong_view'),('dhp12','right_intention'),('khp4#s07','awakening_factors'),('khp4#s04','noble_truths'),('khp4#s08','eightfold_path'),('dhp31','fetters'),('snp1.3#s39','karuna'),('snp1.3#s39','mudita'),('dhp399','patience'),('iti42#s02','hiri'),('iti42#s02','ottappa'),('dhp200','piti'),('ud8.4#s03','passaddhi'),('dhp293','clear_comprehension'),('dhp226','asava'),('iti104#s05','vimutti'),('iti71#s08','right_speech')}
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        self.assertLessEqual(candidates,accepted)
        self.assertTrue(all(key not in accepted for key in SENSE_OVERLAP))
        self.assertEqual({(e['sutta_ref'],e['target_id']):e['review_reason'] for e in held if (e['sutta_ref'],e['target_id']) in SENSE_OVERLAP},SENSE_OVERLAP)
        self.assertNotIn(('iti111#s04','kamacchanda'),accepted)
        self.assertNotIn(('ud8.9#s04','rupa'),accepted)
        self.assertEqual({graph['record_metadata'][ref]['collection'] for ref,term in accepted if term=='sense_bases'},{'ud','mnd-2','mnd-4'})
        self.assertIn(('mnd2.4#s16','sense_bases'),accepted)
        self.assertIn(('mnd4.5#s06','sense_bases'),accepted)
        self.assertEqual(report['integrity_audit']['status'],'passed')
        self.assertEqual(report['total_exact_receipts'],17355+77+23+55+123+59+151+130+112)
        self.assertEqual(report['node_tiers']['canonical'],281)
        for pack in PACKS:
            self.assertTrue(set(EXACT_FORMS)<=set(TERMS[pack.adapter]))

    def test_per_pack_coverage_total_and_zero_preserved(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        terms=report['ontology_headword_coverage']['targets']
        self.assertEqual(set(terms),set(EXACT_FORMS))
        for key,entry in terms.items():
            self.assertEqual(set(entry['by_collection']),{p.id for p in PACKS})
            for status in ('verified','quarantined'):
                self.assertEqual(entry[status+'_mentions'],sum(row[status] for row in entry['by_collection'].values()))
        self.assertEqual(terms['sense_bases']['verified_mentions'],6)
        self.assertEqual(terms['sense_bases']['by_collection']['mnd-2']['verified'],1)
        self.assertEqual(terms['sense_bases']['by_collection']['mnd-4']['verified'],1)
        self.assertEqual(terms['sense_bases']['by_collection']['jat-17']['verified'],0)

    def test_new_semantics_are_directed_and_bound_to_reviewed_receipts(self):
        graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        edges={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e
               for e in graph['edges']}
        for key in [('dhp319','right_view','good_destiny','leads_to'),
                    ('dhp318','wrong_view','bad_destiny','leads_to'),
                    ('dhp31','appamada','fetters','quells'),('dhp293','clear_comprehension','asava','quells'),('iti47#s05','clear_comprehension','moha','quells'),('ud8.4#s03','passaddhi','ending_suffering','leads_to'),('iti42#s02','hiri','kusala','described_as'),('iti42#s02','ottappa','kusala','described_as')]:
            edge=edges[key]
            self.assertEqual(edge['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(edge['editorial_conditions'])
            self.assertNotIn((key[0],key[2],key[1],key[3]),edges)

    def test_fourth_expansion_exact_counts_and_scope(self):
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        targets=report['ontology_headword_coverage']['targets']
        expected={'identity_view': 2+1, 'attachment_to_rites': 1, 'i_am_conceit': 3, 'conceit': 23+2, 'sensual_lust': 17, 'restlessness': 3, 'mindfulness_of_breath': 3, 'mindfulness_foundations': 7, 'bases_of_spiritual_power': 4, 'emptiness': 5, 'signlessness': 7, 'right_endeavour': 2}
        actual={k:sum(v['verified'] for b,v in targets[k]['by_collection'].items() if b not in __import__('test_culaniddesa_third_batch').NEW_PACKS and b not in __import__('test_culaniddesa_second_batch').NEW_PACKS and b not in ('nc-6','nc-7','nc-8','nc-9','nc-5','nc-4','nc-3','mnd','mnd-2','mnd-3','mnd-4','mnd-5','mnd-6','mnd-7','mnd-8','mnd-9','mnd-10','mnd-11','mnd-12','mnd-13','mnd-14','mnd-15','mnd-16')) for k in expected}
        self.assertEqual(actual,expected)
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        self.assertNotIn(('pv2.9#s66','emptiness'),accepted)
        self.assertNotIn(('snp3.8#s01','signlessness'),accepted)
        self.assertNotIn(('iti111#s04','restlessness'),accepted)
        semantic={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in graph['edges']}
        for key in [('thag1.102#s01', 'conceit', 'samadhi', 'hinders'), ('thag1.39#s01', 'sati', 'sensual_lust', 'restrains'), ('thag30.2#s29', 'restlessness', 'citta', 'defiles'), ('thig103.8#s04', 'signlessness', 'vimutti', 'leads_to')]:
            row=semantic[key]
            self.assertEqual(row['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(row['editorial_conditions'])

    def test_fifth_expansion_exact_scope_and_negative_controls(self):
        graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        for ref,key in [('thag60.1#s21','five_aggregates'),('dhp181','renunciation'),('iti45#s02','insight'),('iti45#s02','calm_meditation'),('iti49#s08','disenchantment'),('ud2.1#s06','dispassion'),('snp3.6#s47','latent_tendencies'),('khp8#s15','analytical_knowledges'),('thag1.6#s01','body_mindfulness'),('iti103#s02','origin_suffering'),('iti103#s02','cessation_suffering'),('ud1.1#s02','dependent_origination')]:
            self.assertIn((ref,key),accepted)
        for ref,key in [('iti49#s08','five_aggregates'),('snp4.4#s08','dispassion'),('jat16.9#s3036','dispassion'),('ud1.2#s02','cessation_suffering'),('iti45#s04','insight')]:
            self.assertNotIn((ref,key),accepted)
        for key,pali,sinhala in [('origin_suffering','සමුදයො','දුක්ඛසමුදය'),('cessation_suffering','නිරොධො','දුක්ඛනිරෝධයැ'),('dependent_origination','පටිච්ච','ප්රතීත්යසමුත්පාදය'),('five_aggregates','ඛන්ධා','පඤ්චස්කන්ධයෝ'),('calm_meditation','උපසමො','චිත්තසමථයෙහි'),('dispassion','විරාගිතා','විරාගය')]:
            self.assertEqual(mention_sides('dhp',{'id':'fixture','pali':pali,'sinhala':sinhala},key),(False,True))
        self.assertEqual(report['node_tiers'],{'canonical':281,'contextual_phrase':82})
        expected={'five_aggregates':6,'renunciation':17,'insight':2,'calm_meditation':6,'disenchantment':9,'dispassion':9,'latent_tendencies':4,'analytical_knowledges':3,'body_mindfulness':1,'origin_suffering':5,'cessation_suffering':4,'dependent_origination':3}
        self.assertEqual({k:sum(v['verified'] for b,v in report['ontology_headword_coverage']['targets'][k]['by_collection'].items() if b not in __import__('test_culaniddesa_third_batch').NEW_PACKS and b not in __import__('test_culaniddesa_second_batch').NEW_PACKS and b not in ('nc-6','nc-7','nc-8','nc-9','nc-5','nc-4','nc-3','mnd','mnd-2','mnd-3','mnd-4','mnd-5','mnd-6','mnd-7','mnd-8','mnd-9','mnd-10','mnd-11','mnd-12','mnd-13','mnd-14','mnd-15','mnd-16','nc')) for k in expected},expected)
        self.assertEqual({k:report['ontology_headword_coverage']['targets'][k]['by_collection']['nc']['verified'] for k in expected},{k:int(k=='renunciation') for k in expected})
        self.assertTrue(all(c['mention_telemetry']['canonical_targets_scanned']==281 for c in report['collections'].values()))
        sem={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in graph['edges']}
        for k in [('snp3.6#s47','buddha','latent_tendencies','quells'),('thag60.1#s21','five_aggregates','anatta','described_as'),('iti37#s05','calm_meditation','ending_suffering','leads_to')]:
            self.assertEqual(sem[k]['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(sem[k]['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),sem)

    def test_sixth_expansion_exact_scope_and_reviewed_direction(self):
        graph=json.loads((ROOT/'graph/verified_graph.json').read_text())
        report=json.loads((ROOT/'graph/verification_report.json').read_text())
        accepted={(e['sutta_ref'],e['target_id']) for e in graph['edges'] if e['relation_type']=='mentions'}
        expected=[('ud5.5#s23','five_faculties'),('ud5.5#s23','five_powers'),('snp1.1#s17','five_hindrances'),('dhp178','stream_entry'),('ud5.5#s24','once_returning'),('iti1#s02','non_returning'),('ud8.3#s03','unconditioned'),('dhp242','miserliness'),('iti17#s02','good_friendship'),('khp2#s01','training_precepts'),('vv7.10#s41','higher_virtue'),('thag10.7#s05','higher_mind')]
        self.assertLessEqual(set(expected),accepted)
        counts={'five_faculties':1,'five_powers':1,'five_hindrances':3,'stream_entry':6,'once_returning':5,'non_returning':9,'unconditioned':11,'miserliness':12+1,'good_friendship':10,'training_precepts':29,'higher_virtue':2,'higher_mind':1}
        self.assertEqual({k:sum(v['verified'] for b,v in report['ontology_headword_coverage']['targets'][k]['by_collection'].items() if b not in ('nc-6','nc-7','nc-8','nc-9','nc-5','nc-4','nc-3','mnd','mnd-2','mnd-3','mnd-4','mnd-5','mnd-6','mnd-7','mnd-8','mnd-9','mnd-10','mnd-11','mnd-12','mnd-13','mnd-14','mnd-15','mnd-16')) for k in counts},counts)
        self.assertNotIn(('iti44#s04','five_faculties'),accepted) # physical sense faculties, not spiritual group
        self.assertNotIn(('iti14#s02','five_hindrances'),accepted) # ignorance as single obstruction
        self.assertEqual(report['node_tiers'],{'canonical':281,'contextual_phrase':82})
        for k,pali,sinhala in [('five_faculties','ඉන්ද්රියානි','පස් ඉඳුරෝ'),('five_powers','බලානි','පස් බල'),('five_hindrances','නීවරණෙ','පඤ්චනීවරණයන්')]:
            self.assertEqual(mention_sides('dhp',{'id':'fixture','pali':pali,'sinhala':sinhala},k),(False,True))
        sem={(e['sutta_ref'],e['source_id'],e['target_id'],e['relation_type']):e for e in graph['edges']}
        for k in [('ud4.1#s07','good_friendship','vimutti','conditions'),('ud4.1#s13','good_friendship','sila','conditions'),('iti17#s02','good_friendship','kusala','conditions'),('iti17#s02','good_friendship','akusala','restrains'),('iti26#s02','miserliness','dana','hinders')]:
            self.assertEqual(sem[k]['evidence_gate'],'reviewed_bilingual_fingerprint')
            self.assertTrue(sem[k]['editorial_conditions'])
            self.assertNotIn((k[0],k[2],k[1],k[3]),sem)
