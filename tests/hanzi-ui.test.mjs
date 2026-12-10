import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initHanzi} from '../docs/hanzi-ui.mjs';
class Element {
 constructor(){this.value='';this.children=[];this.classList={toggle(){},add(){}};}
 replaceChildren(){this.children=[];}
 append(...items){this.children.push(...items);}
 add(item){this.children.push(item);}
 addEventListener(){}
}
const elements=new Map();
globalThis.document={getElementById:id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},createElement:()=>new Element()};
globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};
globalThis.fetch=async()=>({ok:true,text:async()=>readFileSync(new URL('../docs/dictionary/words.csv',import.meta.url),'utf8')});
const get=id=>document.getElementById(id);
get('mode').value='taigi';
const ui=initHanzi();
get('result').value='Kin-á-li̍t beh tsia̍h siánn?';
await ui.convert();
assert.equal(get('hanzi').value,'今仔日欲食啥?');
assert.equal(get('mandarin').value,'今天要吃什麼?');
assert.equal(get('copyMandarin').disabled,false);
for(const group of get('candidates').children)assert.equal(group.children[1].value,'0');
const first=get('candidates').children[0].children[1];
first.value='';first.onchange();
assert.ok(get('hanzi').value.startsWith('Kin-á-li̍t'));
get('result').value='xyzxyz!';await ui.convert();
assert.equal(get('hanzi').value,'xyzxyz!');
assert.equal(get('candidates').children[0].children[1].value,'');
console.log('Passed: automatic first candidates, manual override, unknown romanization preserved.');

ui.reset();assert.equal(get('mandarin').value,'');assert.equal(get('copyMandarin').disabled,true);
