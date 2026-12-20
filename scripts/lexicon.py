"""Curated discovery stems (Sinhala-script Pali); no gloss implies equivalence."""
import re
from functools import lru_cache
import unicodedata

# id | English label | Pali form(s) | Sinhala form(s) | type override
CATALOG = """citta|Mind|චිත්ත,චෙතො,මනො,මනසා|සිත,සිත්,චිත්ත,මනස
tanha|Craving|තණ්හ|තණ්හා,තෘෂ්ණා,තන්හා
tanha_ending|Ending of craving|තණ්හක්ඛය|තෘෂ්ණාක්ෂය,තෘෂ්ණාක්‍ෂය
appamada|Heedfulness|අප්පමාද,අප්පමත්ත|අප්‍රමාද,නොපමා,නො පමා
pamada|Heedlessness|පමාද,පමත්ත|ප්‍රමාද,පමා
sila|Virtue|සීල|සීල,ශීල
panna|Wisdom|පඤ්ඤ,භූරි|ප්‍රඥා,නුවණ,පැණ
metta|Loving-kindness|මෙත්ත|මෛත්‍රි,මෛත්‍රී,මෙත්,මෛත්‍ර්‍ය
kodha|Anger|කොධ,කුද්ධ|ක්‍රෝධ,කිප,කෝප
buddha|Buddha|බුද්ධ,තථාගත|බුද්ධ,බුදු,තථාගත|Person
mara|Māra|මාර|මාර,මරු|Person
arahant|Arahant|අරහන්ත,අරහං,අරහත|අරහත්,රහත්,අර්හත්,අරහද්
bhikkhu|Monk|භික්ඛු|භික්ෂු,භික්‍ෂු,මහණ
bala|Fool|බාල|බාල,අනුවණ,අඥාන
pandita|Wise person|පණ්ඩිත,මෙධාවි|පණ්ඩිත,නුවණැති,ප්‍රාඥ
magga|Path|මග්ග|මාර්ග,මාර්‍ග,මඟ,මග
jhana|Absorption|ඣාන,ඣාය|ධ්‍යාන,දැහැන්,භාවනා
samadhi|Concentration|සමාධි,සමාහිත|සමාධි,සමාහිත
samsara|Round of rebirth|සංසාර|සංසාර,සසර
kusala|Wholesome conduct|කුසල|කුසල
akusala|Unwholesome conduct|අකුසල,පාප,දුච්චරිත|අකුසල,පාප,දුශ්චරිත
punna|Merit|පුඤ්ඤ|පින,පින්,පුණ්‍ය
dana|Giving|දාන,දද,දජ්ජා|දාන,දන්,දීම,දෙන්නේ
sacca|Truth|සච්ච,සතියා|සත්‍ය,සැබෑ,සත්
lobha|Greed|ලොභ|ලෝභ,ලොබ
dosa|Aversion|දොස|ද්වේෂ,ද්වෙෂ,දොස්
moha|Delusion|මොහ|මෝහ,මෝඩ,මුළාව
issa|Envy|ඉස්සා|ඊර්ෂ්‍යා,ඊර්‍ෂ්‍යා,ඉරිසියා
saddha|Confidence|සද්ධා,සද්ධො|ශ්‍රද්ධා,සැදැහැ
sangha|Saṅgha|සඞ්ඝ,සංඝ|සංඝ,සඟ,සඞ්ඝ
jati|Birth|ජාති|ජාති,ඉපද,උපත
jara|Ageing|ජරා,ජිණ්ණ|ජරා,මහලු,වයස්
marana|Death|මරණ,මච්චු,මතා|මරණ,මිය,මළ
elephant|Elephant image|නාග,හත්ථි,කුඤ්ජර|ඇත්,හස්ති,කුඤ්ජර
wheel|Wheel image|චක්ක|රෝද,සක,චක්‍ර
shadow|Shadow image|ඡායා|සෙවණ,සෙවන
flower|Flower image|පුප්ඵ,පුප්ඵානි|මල,මල්,පුෂ්ප
tree|Tree image|රුක්ඛ,දුම|රුක,වෘක්ෂ,වෘක්‍ෂ,ගස
river|River image|නදී,සරිතා,ඔඝ|ගඟ,ගංගා,සැඩපහර
flood|Flood image|ඔඝ|ගංවතුර,මහවතුර,සැඩපහර
boat|Boat image|නාවා|නැව,ඔරුව
monkey|Monkey image|වානර,මක්කට|වඳුර,වානර
lotus|Lotus image|පදුම,උප්පල|නෙළුම්,පියුම්,උපුල්
sleep|Sleep image|නිද්දා,සුප|නිද,නින්ද
mind_tamed|Tamed mind|චිත්තං දන්තං|සිත දැමුනේ
heedless|Acting heedlessly|පමත්තචාරි|පමා වැ වසන
training|Meditative application|යොග|යෙදීමෙන්
divine|Deva|දෙව,දිබ්බ|දෙවි,දිව්‍ය"""
def normalize(text):
    return unicodedata.normalize('NFC',text).replace('\u200d','').replace('\u200c','')

@lru_cache(maxsize=12000)
def tokens(text):
    # Keep Sinhala combining marks inside a word; punctuation is a separator.
    return tuple(''.join(c if '\u0d80'<=c<='\u0dff' else ' ' for c in normalize(text)).split())

def match(text, forms):
    words=tokens(text)
    for form in forms:
        fs=tokens(form)
        for i in range(len(words)-len(fs)+1):
            if fs and words[i:i+len(fs)-1]==fs[:-1] and words[i+len(fs)-1].startswith(fs[-1]):
                return True
    return False

def entries():
    for line in CATALOG.splitlines():
        k,en,pa,si,*typ=line.split('|')
        p,s=tuple(pa.split(',')),tuple(si.split(','))
        yield k,(p[0],s[0],en),p,s,(typ or ['Concept'])[0]
