import {restorePublisherSources} from './core-publisher.mjs';
const idPattern=/^[a-z]{2,12}[a-z0-9_-]{0,12}$/;
const releasePattern=/^[A-Za-z0-9_.-]{1,125}$/;
const rawSource=/^https:\/\/raw\.githubusercontent\.com\/pathnirvana\/tipitaka\.lk\/[a-f0-9]{40}\/public\/static\/text\/(kn-[a-z0-9-]+|[a-z0-9-]+)\.json$/;
const readers=new Set(['nc-6','nc-7','nc-8','nc-9','nc-10','nc-11','nc-12','nc-13','nc-16','nc-15','nc-14','nc-5','nc-4','nc-3','nc-2','nc-1','nc','mnd-16','mnd-15','mnd-14','mnd-13','mnd-12','mnd-11','mnd-10','mnd-9','mnd-8','mnd-7','mnd-6','mnd-5','mnd-4','mnd-3','mnd-2','mnd','jat-22-10','jat-22-9','jat-22-8','jat-22-7','jat-22-6','jat-22-5','jat-22-4','jat-22-3','jat-22-2','jat-22','jat-21-closing','jat-21','jat-20','jat-19','jat-18','jat-17','jat-16','jat-15','jat-14','jat-13','jat-12','jat-11','jat-10','jat-9','jat-8','jat-7','jat-6','jat-5','jat-4','jat-3','jat-2','jat','cp','bv-closing','bv-22-24','bv-19-21','bv-16-18','bv-13-15','bv-10-12','bv-7-9','bv-4-6','bv-1-3','bv','pv','pv-2','pv-3','pv-4','vv','vv-2','vv-3','vv-4','vv-5','vv-6','vv-7','dhp','ud','iti','snp','snp-2','snp-3','snp-4','snp-5','khp','thag','thag-2','thag-3','thag-4','thag-5','thag-6','thag-7','thag-8','thag-9','thag-10','thag-11','thag-12','thag-13','thag-14','thag-16','thag-20','thag-30','thag-40','thag-50','thag-60','thag-70','thig','thig-3-4','thig-5','thig-6','thig-7','thig-8-11','nikaya','range']);
export const validPackId=x=>typeof x==='string'&&idPattern.test(x);
export const manifestRelease=x=>{const r=x?.build_id??x?.manifest_version??x?.manifest?.version??x?.manifest?.release??x?.version;return typeof r==='string'&&releasePattern.test(r)?r:null;};
export class ManifestMismatch extends Error{constructor(){super('The graph data and this release do not match. Reload and try again.');this.name='ManifestMismatch';}}
function normalizeSource(input,book){
 const s=input?.source??{};
 const match=typeof s.url==='string'&&rawSource.exec(s.url);
 const file=s.filename??input.filename??match?.[1];
 const pages=s.page_count??input.page_count,reader=s.reader??input.source_reader??s.source_reader;
 if(!match||match[1]!==file||typeof s.sha256!=='string'||!/^[a-f0-9]{64}$/.test(s.sha256)||!Number.isInteger(pages)||pages<1||pages>5000||!readers.has(reader))throw Error('Invalid pinned source for '+book+'.');
 if(['nc-6','nc-7','nc-8','nc-9','nc-10','nc-11','nc-12','nc-13','nc-16','nc-15','nc-14'].includes(reader)&&(book!==reader||file!=='kn-nc-5'||pages!==144||input.ref_prefix!==('nc'+(Number(reader.slice(3))+1)+'.')||input.canonical_book!=='nc'))throw Error('Invalid pinned Cūḷaniddesa exposition source.');
 if(reader==='nc-5'&&(book!=='nc-5'||file!=='kn-nc-5'||pages!==144||input.ref_prefix!=='nc6.'||input.canonical_book!=='nc'))throw Error('Invalid pinned Dhotaka exposition source.');
 if(reader==='nc-4'&&(book!=='nc-4'||file!=='kn-nc'||pages!==96||input.ref_prefix!=='nc5.'||input.canonical_book!=='nc'))throw Error('Invalid pinned Mettagu exposition source.');
 if(reader==='nc-3'&&(book!=='nc-3'||file!=='kn-nc'||pages!==96||input.ref_prefix!=='nc4.'||input.canonical_book!=='nc'))throw Error('Invalid pinned Punnaka exposition source.');
 if(reader==='nc-2'&&(book!=='nc-2'||file!=='kn-nc'||pages!==96||input.ref_prefix!=='nc3.'||input.canonical_book!=='nc'))throw Error('Invalid pinned Tissametteyya exposition source.');
 if(reader==='nc-1'&&(book!=='nc-1'||file!=='kn-nc'||pages!==96||input.ref_prefix!=='nc2.'||input.canonical_book!=='nc'))throw Error('Invalid pinned Ajita exposition source.');
 if(reader==='nc'&&(book!=='nc'||file!=='kn-nc'||pages!==96||input.ref_prefix!=='nc1.'||input.canonical_book!=='nc'))throw Error('Invalid pinned Cūḷaniddesa opening source.');
 if(reader==='mnd-8'&&(book!=='mnd-8'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd8.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 8 source.');
 if(reader==='mnd-9'&&(book!=='mnd-9'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd9.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 9 source.');
 if(reader==='mnd-16'&&(book!=='mnd-16'||file!=='kn-mn-14'||pages!==133||input.ref_prefix!=='mnd16.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 16 source.');
 if(reader==='mnd-15'&&(book!=='mnd-15'||file!=='kn-mn-14'||pages!==133||input.ref_prefix!=='mnd15.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 15 source.');
 if(reader==='mnd-14'&&(book!=='mnd-14'||file!=='kn-mn-14'||pages!==133||input.ref_prefix!=='mnd14.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 14 source.');
 if(reader==='mnd-13'&&(book!=='mnd-13'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd13.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 13 source.');
 if(reader==='mnd-12'&&(book!=='mnd-12'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd12.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 12 source.');
 if(reader==='mnd-11'&&(book!=='mnd-11'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd11.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 11 source.');
 if(reader==='mnd-10'&&(book!=='mnd-10'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd10.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 10 source.');
 if(reader==='mnd-7'&&(book!=='mnd-7'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd7.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 7 source.');
 if(reader==='mnd-6'&&(book!=='mnd-6'||file!=='kn-mn-6'||pages!==152||input.ref_prefix!=='mnd6.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 6 source.');
 if(reader==='mnd-5'&&(book!=='mnd-5'||file!=='kn-mn'||pages!==80||input.ref_prefix!=='mnd5.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 5 source.');
 if(reader==='mnd-4'&&(book!=='mnd-4'||file!=='kn-mn'||pages!==80||input.ref_prefix!=='mnd4.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 4 source.');
 if(reader==='mnd-3'&&(book!=='mnd-3'||file!=='kn-mn'||pages!==80||input.ref_prefix!=='mnd3.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 3 source.');
 if(reader==='mnd-2'&&(book!=='mnd-2'||file!=='kn-mn'||pages!==80||input.ref_prefix!=='mnd2.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa chapter 2 source.');
 if(reader==='mnd'&&(book!=='mnd'||file!=='kn-mn'||pages!==80||input.ref_prefix!=='mnd1.'||input.canonical_book!=='mnd'))throw Error('Invalid pinned Mahāniddesa source.');
 if(reader==='snp'&&(book!=='snp'||file!=='kn-snp'||pages!==33))throw Error('The Sn reader supports only the pinned BJT Uragavagga file.');
 if(reader==='snp-2'&&(book!=='snp-2'||file!=='kn-snp-2'||pages!==27||input.ref_prefix!=='snp2.'))throw Error('The Cūḷavagga reader supports only the pinned BJT Cūḷavagga file.');
 if(reader==='snp-3'&&(book!=='snp-3'||file!=='kn-snp-3'||pages!==60||input.ref_prefix!=='snp3.'))throw Error('The Mahāvagga reader supports only the pinned BJT Sutta Nipāta Mahāvagga file.');
 if(reader==='snp-4'&&(book!=='snp-4'||file!=='kn-snp-4'||pages!==32||input.ref_prefix!=='snp4.'))throw Error('The Aṭṭhakavagga reader supports only the pinned BJT Sutta Nipāta Aṭṭhakavagga file.');
 if(reader==='snp-5'&&(book!=='snp-5'||file!=='kn-snp-5'||pages!==24||input.ref_prefix!=='snp5.'))throw Error('The Pārāyanavagga reader supports only the pinned BJT Sutta Nipāta Pārāyanavagga file.');
 if(reader==='jat-3'&&(book!=='jat-3'||file!=='kn-jat'||pages!==102||input.ref_prefix!=='jat3.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Tikanipāta source.');
 if(reader==='jat-4'&&(book!=='jat-4'||file!=='kn-jat'||pages!==102||input.ref_prefix!=='jat4.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Catukkanipāta source.');
 if(reader==='jat-22-10'&&(book!==reader||file!=='kn-jat-22-10'||pages!==67||input.ref_prefix!=='jat228.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Vessantara source.');
 if(reader==='jat-22-9'&&(book!==reader||file!=='kn-jat-22-6'||pages!==103||input.ref_prefix!=='jat227.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Ummagga manifest.');
 if(reader==='jat-22-8'&&(book!==reader||file!=='kn-jat-22-6'||pages!==103||input.ref_prefix!=='jat226.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Vidhura manifest.');
 if(reader==='jat-22-7'&&(book!==reader||file!=='kn-jat-22-6'||pages!==103||input.ref_prefix!=='jat225.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Mahānāradakassapa source.');
 if(reader==='jat-22-6'&&(book!==reader||file!=='kn-jat-22-6'||pages!==103||input.ref_prefix!=='jat224.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Bhūridatta source.');
 if(reader==='jat-22-5'&&(book!=='jat-22-5'||file!=='kn-jat-22'||pages!==73||input.ref_prefix!=='jat223.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Khaṇḍahāla source.');
 if(reader==='jat-22-4'&&(book!=='jat-22-4'||file!=='kn-jat-22'||pages!==73||input.ref_prefix!=='jat222.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Nimī source.');
 if(reader==='jat-22-3'&&(book!=='jat-22-3'||file!=='kn-jat-22'||pages!==73||input.ref_prefix!=='jat221.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Sāma source.');
 if(reader==='jat-22-2'&&(book!=='jat-22-2'||file!=='kn-jat-22'||pages!==73||input.ref_prefix!=='jat220.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Mahājanaka source.');
 if(reader==='jat-22'&&(book!=='jat-22'||file!=='kn-jat-22'||pages!==73||input.ref_prefix!=='jat22.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Mahānipāta Mūgapakkha source.');
 if(reader==='jat-21-closing'&&(book!=='jat-21-closing'||file!=='kn-jat-18'||pages!==112||input.ref_prefix!=='jat210.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Asītinipāta closing source.');
 if(reader==='jat-21'&&(book!=='jat-21'||file!=='kn-jat-18'||pages!==112||input.ref_prefix!=='jat21.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Asītinipāta opening source.');
 if(reader==='jat-20'&&(book!=='jat-20'||file!=='kn-jat-18'||pages!==112||input.ref_prefix!=='jat20.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Sattatinipāta source.');
 if(reader==='jat-19'&&(book!=='jat-19'||file!=='kn-jat-18'||pages!==112||input.ref_prefix!=='jat19.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Saṭṭhinipāta source.');
 if(reader==='jat-18'&&(book!=='jat-18'||file!=='kn-jat-18'||pages!==112||input.ref_prefix!=='jat18.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Paññāsanipāta source.');
 if(reader==='jat-17'&&(book!=='jat-17'||file!=='kn-jat-15'||pages!==108||input.ref_prefix!=='jat17.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Cattāḷīsanipāta source.');
 if(reader==='jat-16'&&(book!=='jat-16'||file!=='kn-jat-15'||pages!==108||input.ref_prefix!=='jat16.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Tiṃsatinipāta source.');
 if(reader==='jat-15'&&(book!=='jat-15'||file!=='kn-jat-15'||pages!==108||input.ref_prefix!=='jat15.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Vīsatinipāta source.');
 if(reader==='jat-14'&&(book!=='jat-14'||file!=='kn-jat-11'||pages!==74||input.ref_prefix!=='jat14.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Pakiṇṇakanipāta source.');
 if(reader==='jat-13'&&(book!=='jat-13'||file!=='kn-jat-11'||pages!==74||input.ref_prefix!=='jat13.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Terasakanipāta source.');
 if(reader==='jat-12'&&(book!=='jat-12'||file!=='kn-jat-11'||pages!==74||input.ref_prefix!=='jat12.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Dvādasakanipāta source.');
 if(reader==='jat-11'&&(book!=='jat-11'||file!=='kn-jat-11'||pages!==74||input.ref_prefix!=='jat11.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Ekādasakanipāta source.');
 if(reader==='jat-10'&&(book!=='jat-10'||file!=='kn-jat-5'||pages!==91||input.ref_prefix!=='jat10.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Dasakanipāta source.');
 if(reader==='jat-9'&&(book!=='jat-9'||file!=='kn-jat-5'||pages!==91||input.ref_prefix!=='jat9.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Navakanipāta source.');
 if(reader==='jat-8'&&(book!=='jat-8'||file!=='kn-jat-5'||pages!==91||input.ref_prefix!=='jat8.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Aṭṭhakanipāta source.');
 if(reader==='jat-7'&&(book!=='jat-7'||file!=='kn-jat-5'||pages!==91||input.ref_prefix!=='jat7.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Sattanipāta source.');
 if(reader==='jat-6'&&(book!=='jat-6'||file!=='kn-jat-5'||pages!==91||input.ref_prefix!=='jat6.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Chakkanipāta source.');
 if(reader==='jat-5'&&(book!=='jat-5'||file!=='kn-jat-5'||pages!==91||input.ref_prefix!=='jat5.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Pañcakanipāta source.');
 if(reader==='jat-2'&&(book!=='jat-2'||file!=='kn-jat'||pages!==102||input.ref_prefix!=='jat2.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Dukanipāta source.');
 if(reader==='jat'&&(book!=='jat'||file!=='kn-jat'||pages!==102||input.ref_prefix!=='jat1.'||input.canonical_book!=='jat'))throw Error('Invalid pinned Jātaka Ekakanipāta source.');
 if(reader==='cp'&&(book!=='cp'||file!=='kn-cp'||pages!==39||input.canonical_book||input.ref_prefix))throw Error('Invalid pinned Cariyāpiṭaka source.');
 if(reader==='bv-closing'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv25.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa closing source.');
 if(reader==='bv-22-24'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv22.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 22–24 source.');
 if(reader==='bv-19-21'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv19.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 19–21 source.');
 if(reader==='bv-16-18'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv16.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 16–18 source.');
 if(reader==='bv-13-15'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv13.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 13–15 source.');
 if(reader==='bv-10-12'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv10.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 10–12 source.');
 if(reader==='bv-7-9'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv7.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 7–9 source.');
 if(reader==='bv-4-6'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv4.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 4–6 source.');
 if(reader==='bv-1-3'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!=='bv3.'||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa chapters 1–3 source.');
 if(reader==='bv'&&(book!==reader||file!=='kn-bv'||pages!==123||input.ref_prefix!==undefined||input.canonical_book!=='bv'))throw Error('Invalid pinned Buddhavaṃsa opening source.');
 if(reader==='pv'&&(book!==reader||file!=='kn-pv'||pages!==80||input.ref_prefix!=='pv1.'||input.canonical_book!=='pv'))throw Error('Invalid pinned Petavatthu source.');
 if(reader==='pv-2'&&(book!==reader||file!=='kn-pv'||pages!==80||input.ref_prefix!=='pv2.'||input.canonical_book!=='pv'))throw Error('Invalid pinned Petavatthu Ubbarīvagga source.');
 if(reader==='pv-3'&&(book!==reader||file!=='kn-pv'||pages!==80||input.ref_prefix!=='pv3.'||input.canonical_book!=='pv'))throw Error('Invalid pinned Petavatthu Cūḷavagga source.');
 if(reader==='pv-4'&&(book!==reader||file!=='kn-pv'||pages!==80||input.ref_prefix!=='pv4.'||input.canonical_book!=='pv'))throw Error('Invalid pinned Petavatthu Mahāvagga source.');
 if(reader==='vv-7'&&(book!==reader||file!=='kn-vv'||pages!==109||input.ref_prefix!=='vv7.'||input.canonical_book!=='vv'))throw Error('Invalid pinned Sunikkhittavagga source.');
 if(reader==='vv-6'&&(book!==reader||file!=='kn-vv'||pages!==109||input.ref_prefix!=='vv6.'||input.canonical_book!=='vv'))throw Error('Invalid pinned Pāyāsivagga source.');
 if(reader==='vv-5'&&(book!==reader||file!=='kn-vv'||pages!==109||input.ref_prefix!=='vv5.'||input.canonical_book!=='vv'))throw Error('Invalid pinned Mahārathavagga source.');
 if(reader==='vv-4'&&(book!==reader||file!=='kn-vv'||pages!==109||input.ref_prefix!=='vv4.'||input.canonical_book!=='vv'))throw Error('Invalid pinned Mañjeṭṭhakavagga source.');
 if(reader==='vv-3'&&(book!==reader||file!=='kn-vv'||pages!==109||input.ref_prefix!=='vv3.'||input.canonical_book!=='vv'))throw Error('Invalid pinned Pāricchattakavagga source.');
 if(reader==='vv-2'&&(book!==reader||file!=='kn-vv'||pages!==109||input.ref_prefix!=='vv2.'||input.canonical_book!=='vv'))throw Error('Invalid pinned Cittalatāvagga source.');
 if(reader==='vv'&&(book!=='vv'||file!=='kn-vv'||pages!==109||input.ref_prefix!=='vv1.'))throw Error('Invalid pinned Vimānavatthu source.');
 if(reader==='khp'&&(book!=='khp'||file!=='kn-khp'||pages!==11||input.ref_prefix))throw Error('The Khuddakapāṭha reader supports only its pinned BJT file.');
 if(reader==='thig'&&(book!=='thig'||file!=='kn-thig'||pages!==55||input.ref_prefix!=='thig101.'||input.canonical_book!=='thig'))throw Error('Invalid pinned Therīgāthā opening source.');
 if(reader==='thig-3-4'&&(book!==reader||file!=='kn-thig'||pages!==55||input.ref_prefix!=='thig102.'||input.canonical_book!=='thig'))throw Error('Invalid pinned Therīgāthā 3–4 source.');
 if(reader==='thig-5'&&(book!==reader||file!=='kn-thig'||pages!==55||input.ref_prefix!=='thig103.'||input.canonical_book!=='thig'))throw Error('Invalid pinned Therīgāthā Five-Verse source.');
 if(reader==='thig-6'&&(book!==reader||file!=='kn-thig'||pages!==55||input.ref_prefix!=='thig104.'||input.canonical_book!=='thig'))throw Error('Invalid pinned Therīgāthā Six-Verse source.');
 if(reader==='thig-7'&&(book!==reader||file!=='kn-thig'||pages!==55||input.ref_prefix!=='thig105.'||input.canonical_book!=='thig'))throw Error('Invalid pinned Therīgāthā Seven-Verse source.');
 if(reader==='thig-8-11'&&(book!==reader||file!=='kn-thig'||pages!==55||input.ref_prefix!=='thig106.'||input.canonical_book!=='thig'))throw Error('Invalid pinned Therīgāthā nipātas 8, 9, 11, 12, 16, 20, 30, 40 and Mahānipāta source.');
 if(reader==='thag'&&(book!=='thag'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag1.'))throw Error('Invalid pinned Theragāthā One-Verse source.');
 if(reader==='thag-2'&&(book!=='thag-2'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag2.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Two-Verse source.');
 if(reader==='thag-3'&&(book!=='thag-3'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag3.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Three-Verse source.');
 if(reader==='thag-4'&&(book!=='thag-4'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag4.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Four-Verse source.');
 if(reader==='thag-5'&&(book!=='thag-5'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag5.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Five-Verse source.');
 if(reader==='thag-6'&&(book!=='thag-6'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag6.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Six-Verse source.');
 if(reader==='thag-7'&&(book!=='thag-7'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag7.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Seven-Verse source.');
 if(reader==='thag-8'&&(book!=='thag-8'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag8.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Eight-Verse source.');
 if(reader==='thag-9'&&(book!=='thag-9'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag9.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Nine-Verse source.');
 if(reader==='thag-10'&&(book!=='thag-10'||file!=='kn-thag'||pages!==81||input.ref_prefix!=='thag10.'||input.canonical_book!=='thag'))throw Error('Invalid pinned Theragāthā Ten-Verse source.');
 if(/^thag-(11|12|13|14|16|20)$/.test(reader)&&(book!==reader||file!=='kn-thag-11'||pages!==62||input.ref_prefix!==reader.replace('-','')+'.'||input.canonical_book!=='thag'))throw Error('Invalid second Theragāthā source.');
 const max=s.max_bytes??s.max_source_bytes??input.max_source_bytes??32*1024*1024;
 if(!Number.isSafeInteger(max)||max<1||max>64*1024*1024)throw Error('Invalid source size limit.');
 return Object.freeze({url:s.url,hash:s.sha256,pages,reader,file,max});
}
export function normalizeManifest(raw){
 raw=restorePublisherSources(raw);
 if(!raw?.manifest){if(raw?.schema_version!==undefined||raw?.build_id!==undefined)throw new ManifestMismatch();return null;}
 const release=manifestRelease(raw);
 if(!release||raw.schema_version!==2)throw new ManifestMismatch();
 const {collections,journeys=[]}=raw.manifest;
 if(!collections||typeof collections!=='object'||Array.isArray(collections)||!Object.keys(collections).length||Object.keys(collections).length>(raw.partition_version===1?1024:96)||!Array.isArray(journeys))throw Error('Invalid graph manifest.');
 const entries=Object.entries(collections).map(([id,pack])=>{
   const titles=pack.titles??pack.title;
   if(!validPackId(id)||!titles||['si','pi','en'].some(lang=>typeof titles[lang]!=='string'||!titles[lang].trim()||titles[lang].length>160)||typeof pack.color!=='string'||!/^#[0-9a-f]{6}$/i.test(pack.color))throw Error('Invalid collection metadata.');
   const source=normalizeSource(pack,id);
   const {ref_prefix,canonical_book,defer_suttas,heading_ranges}=pack;
   if(heading_ranges!==undefined&&(!Array.isArray(heading_ranges)||heading_ranges.length>100||heading_ranges.some(r=>!/^[a-z][a-z0-9-]*-vagga-$/.test(r?.prefix)||!Number.isInteger(r.first)||!Number.isInteger(r.last)||r.first<0||r.last<r.first||r.last>99999)))throw Error('Invalid compact heading ranges.');
   if(defer_suttas!==undefined&&defer_suttas!==true)throw Error("Invalid deferred title flag.");
   if((ref_prefix!==undefined&&!/^[a-z]{2,12}[1-9]\d*\.$/.test(ref_prefix))||(canonical_book!==undefined&&!Object.hasOwn(collections,canonical_book)))throw Error('Invalid native route or canonical book.');
   return [id,Object.freeze({id,titles,source,filename:source.file,label:titles.en,color:pack.color,ref_prefix,canonical_book,defer_suttas,heading_ranges})];
 });
 // Bound request fan-out by physical shard and guard canonical fan-out independently.
 // The separate raw/gzip CI budgets continue to govern startup transfer size.
 const byId=new Map(entries), counts=new Map();
 for(const [id,pack] of entries){
   const parent=pack.canonical_book??id;
   const group=byId.get(parent);
   if(!group||(group.canonical_book!==undefined&&group.canonical_book!==parent))throw Error('Invalid canonical book hierarchy.');
   const count=1+(counts.get(parent)??0);
   if(count>(raw.partition_version===1?256:36))throw Error('Too many physical shards in a canonical book.');
   counts.set(parent,count);
 }
 if(counts.size>32)throw Error('Too many canonical books in one manifest.');
 const allRanges=entries.flatMap(([id,p])=>(p.heading_ranges??[]).map(r=>({...r,id}))).sort((a,b)=>a.prefix.localeCompare(b.prefix)||a.first-b.first);
 for(let i=1;i<allRanges.length;i++)if(allRanges[i].prefix===allRanges[i-1].prefix&&allRanges[i].first<=allRanges[i-1].last)throw Error('Overlapping native heading ranges.');
 const prefixes=entries.map(([,x])=>x.ref_prefix).filter(Boolean);
 if(new Set(prefixes).size!==prefixes.length)throw Error('Ambiguous native receipt route.');
 const ids=new Set();for(const j of journeys){
   if(!j||typeof j.id!=='string'||!/^[a-z0-9-]{1,76}$/.test(j.id)||ids.has(j.id)||!Array.isArray(j.steps)||typeof j.title!=='string')throw Error('Invalid guided journey metadata.');
   ids.add(j.id);
 }
 return Object.freeze({release,collections:Object.freeze(Object.fromEntries(entries)),journeys:Object.freeze(journeys)});
}
const routeCaches=new WeakMap();
export function inferPack(ref,books){
 if(typeof ref!=='string'||!books||ref.length>150)return null;
 // Manifest collections are frozen after validation. Reused receipt references
 // must not re-scan every physical book for each edge and anchor. Mutable
 // test/legacy maps keep the exact uncached behavior.
 if(!Object.isFrozen(books))return inferPackUncached(ref,books);
 let cache=routeCaches.get(books);if(!cache){cache=new Map();routeCaches.set(books,cache);}
 if(cache.has(ref))return cache.get(ref);
 const result=inferPackUncached(ref,books);
 if(cache.size>=8192)cache.delete(cache.keys().next().value);
 cache.set(ref,result);return result;
}
function inferPackUncached(ref,books){
 if(typeof ref!=='string'||!books||ref.length>150)return null;
 // Explicit verified range ownership precedes heuristic legacy prefixes.
 for(const [id,pack] of Object.entries(books))for(const range of pack.heading_ranges??[]){
   if(ref.startsWith(range.prefix)&&/^[0-9]{1,5}$/.test(ref.slice(range.prefix.length))){
     const n=+ref.slice(range.prefix.length);if(n>=range.first&&n<=range.last)return id;
   }
 }
 // Native hierarchy IDs are schema-checked independently of passage numbers.
 // A numeric ref_prefix can differ from the pack ID (jat7. vs jat-7).
 if(ref==='khp-book'&&Object.hasOwn(books,'khp'))return 'khp';
 if(/^iti-vagga-[1-4]-[1-9]$/.test(ref)&&Object.hasOwn(books,'iti'))return 'iti';
 const chapterRoute=Object.entries(books).find(([id,pack])=>validPackId(id)&&
   typeof pack.ref_prefix==='string'&&/^[a-z][a-z0-9-]*\.$/.test(pack.ref_prefix)&&
   ref.startsWith(pack.ref_prefix.slice(0,-1)+'-vagga-')&&
   /^[0-9]{1,4}$/.test(ref.slice((pack.ref_prefix.slice(0,-1)+'-vagga-').length)));
 if(chapterRoute)return chapterRoute[0];
 const route=Object.entries(books).find(([,pack])=>pack.ref_prefix&&ref.startsWith(pack.ref_prefix)&&/^[1-9]\d*(?:#s(?:0[1-9]|[1-9]\d+))?$/.test(ref.slice(pack.ref_prefix.length)));
 if(route)return route[0];
 const ids=Object.keys(books).sort((a,b)=>b.length-a.length||a.localeCompare(b));
 for(const id of ids){
   if(!validPackId(id)||!ref.startsWith(id))continue;
   const tail=ref.slice(id.length);
   if(/^[1-9]\d*(?:\.[1-9]\d*)?(?:#s(?:0[1-9]|[1-9]\d+))?$/.test(tail)||/^-vagga-\d+$/.test(tail))return id;
 }
 return null;
}
export function nativeAnchor(anchor,books,book){
 if(typeof anchor!=='string'||!book||!books?.[book])return null;
 const m=/^([a-z][a-z0-9-]{1,34})\/(0|[1-9][0-9]{0,4})-(0|[1-9][0-9]{0,4})$/.exec(anchor);
 const meta=books[book];
 return m&&m[1]===meta.filename&&+m[2]<(meta.source?.pages??100000)?{file:m[1],page:+m[2],entry:+m[3]}:null;
}
