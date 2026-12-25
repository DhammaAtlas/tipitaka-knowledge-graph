"""Portable concept scans extend discovery without weakening bilingual gates."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from extract_graph import CANONICAL_TERMS, TERMS, mention_sides
from packs import PACKS
from reviewed_lexicon import canonical_sides


class FullCanonicalLexiconTest(unittest.TestCase):
    def test_all_packs_cover_entire_inventory(self):
        self.assertEqual(len(CANONICAL_TERMS),155)
        for pack in PACKS:
            self.assertGreaterEqual(set(TERMS[pack.adapter]),set(CANONICAL_TERMS))
            row={'id':'synthetic','pali':'අවිජ්ජා','sinhala':'අවිද්‍යා'}
            self.assertEqual(mention_sides(pack.adapter,row,'ignorance'),(True,True))
            row['sinhala']=''
            self.assertEqual(mention_sides(pack.adapter,row,'ignorance'),(True,False))

    def test_portable_becoming_excludes_the_ordinary_verb(self):
        self.assertEqual(canonical_sides({'pali':'භවති','sinhala':'භවය'},'becoming',CANONICAL_TERMS),
                         (False,True))
        self.assertEqual(canonical_sides({'pali':'පුනබ්භවං','sinhala':'පුනර්‍භවය'},'becoming',CANONICAL_TERMS),
                         (True,True))

    def test_portable_mara_does_not_confuse_death_for_mara(self):
        row={'pali':'මාරණං','sinhala':'මාරයාගේ'}
        self.assertEqual(canonical_sides(row,'mara',CANONICAL_TERMS),(False,True))
