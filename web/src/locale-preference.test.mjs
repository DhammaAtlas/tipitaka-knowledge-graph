import assert from 'node:assert/strict';
import test from 'node:test';
import {initialLanguage,persistLanguage} from './locale-preference.mjs';
import {parseUrlState,serializeUrlState} from './url-state.mjs';
import {readingOrder} from './reading-model.mjs';
import {t} from './i18n.mjs';

test('Sinhala first visit, stored preference next, modern explicit URL wins',()=>{
 const state=new Map();
 const prefs={getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v)};
 assert.equal(initialLanguage('',prefs),'sinhala');
 persistLanguage('en',prefs);
 assert.equal(initialLanguage('',prefs),'en');
 assert.equal(initialLanguage('?language=si&lang=pi',prefs),'pali');
 assert.equal(initialLanguage('?lang=en',prefs),'en');
 assert.equal(initialLanguage('?lang=broken&language=en',prefs),'en');
 assert.equal(initialLanguage('',{getItem(){throw Error('blocked')}}),'sinhala');
 assert.equal(parseUrlState('?lang=pi&language=en').language,'pi');
 assert.equal(serializeUrlState({language:'en'},{includeLanguage:true}),'lang=en');
 assert.equal(serializeUrlState({language:'pi'}),'lang=pi');
});

test('reading order and primary search label follow the explicit active language',()=>{
 assert.deepEqual(readingOrder('sinhala'),['sinhala','pali']);
 assert.deepEqual(readingOrder('pali'),['pali','sinhala']);
 assert.deepEqual(readingOrder('en'),['pali','sinhala']);
 assert.equal(new Set(['en','sinhala','pali'].map(lang=>t(lang,'commandSearch'))).size,3);
});
