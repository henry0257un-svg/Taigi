import assert from 'node:assert/strict';
import {toMandarin} from '../docs/mandarin.mjs';
for(const [source,expected] of [
 ['你欲去就位','你要去哪裡'],['你欲去佗位？','你要去哪裡？'],
 ['今仔日欲食啥？','今天要吃什麼？'],['你食飽未？','你吃飽了嗎？'],
 ['明仔載欲轉厝','明天欲回家'],['為啥物？','為什麼？'],
 ['請就位','請就位'],['食物、欲望','食物、欲望'],['xyz!','xyz!'],['','']
])assert.equal(toMandarin(source).text,expected);
assert.ok(toMandarin('lí').hasRomanization);
assert.equal(toMandarin('未知詞句').changes,0);
console.log('Passed: Mandarin phrase conversion, user example, unchanged unknowns, no global 就位 correction.');
