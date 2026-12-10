import {toMandarin} from './mandarin.mjs?v=9';
import {buildDictionary,segment,compose} from './hanzi-engine.mjs';
export function initHanzi(){
 const $=id=>document.getElementById(id);let dictionary=null,pending=null,parts=[],generation=0;
 function translate(){
  const source=$('hanzi').value;const result=toMandarin(source);$('mandarin').value=result.text;
  $('copyMandarin').disabled=!result.text.trim();
  $('mandarinStatus').textContent=!source.trim()?'選好漢字後，這裡會自動更新。':result.hasRomanization?'部分內容仍是拼音，請先核對上方漢字。未能轉換的內容會原樣保留。':result.changes?'已轉換常見詞句。這是國語參考草稿，未能轉換的內容會原樣保留，請核對後使用。':'未找到可轉換的常見詞句，已保留原文；這不代表原文已是國語。';
 }
 function message(text,error=false){$('hanziStatus').textContent=text;$('hanziStatus').classList.toggle('error',error);}
 function reset(){generation++;parts=[];$('candidates').replaceChildren();$('hanzi').value='';translate();$('convert').disabled=false;message('辨識完成後可查候選字，也可以直接在上方貼入台羅拼音。');}
 async function load(){if(dictionary)return dictionary;if(!pending)pending=fetch('./dictionary/words.csv').then(r=>{if(!r.ok)throw Error('詞典載入失敗，請連線後重試');return r.text();}).then(t=>dictionary=buildDictionary(t)).catch(e=>{pending=null;throw e;});return pending;}
 function update(){ $('hanzi').value=compose(parts);translate();const unresolved=parts.filter(p=>!p.literal&&!p.selected).length;message(unresolved?`還有 ${unresolved} 段保留拼音，請選字或在下方自行修改。`:'已自動選好第一候選。請核對文字，選錯的字可以點選更換。');}
 function render(){const root=$('candidates');root.replaceChildren();let index=0;for(const p of parts){if(p.literal)continue;index++;const box=document.createElement('div');box.className='candidateGroup';const label=document.createElement('label');label.textContent=p.raw;const select=document.createElement('select');select.id=`candidate-${index}`;label.htmlFor=select.id;const original=new Option('保留拼音／待選字','');select.add(original);p.candidates.forEach((e,j)=>select.add(new Option(`${e.title} · ${e.reading}${e.type==='tone'?'〔忽略聲調〕':''}`,String(j))));select.value=p.selected?String(p.candidates.indexOf(p.selected)):'';select.onchange=()=>{p.selected=select.value===''?null:p.candidates[Number(select.value)];update();};const hint=document.createElement('small');hint.textContent=p.candidates.length?`${p.candidates.length} 個候選；常用字優先；請核對自動選字，可點選更換`:'找不到候選，請修正拼音或手動填字';if(!p.candidates.length)box.classList.add('unmatched');box.append(label,select,hint);root.append(box);}}
 async function convert(){const text=$('result').value.trim();const ticket=++generation;if(!text){reset();message('請先錄音辨識，或在上方貼入台羅拼音。');return;}if($('mode').value!=='taigi'){reset();message('請切換到台語模式再查候選字。');return;}$('convert').disabled=true;message('正在讀取詞典與比對讀音…');try{const d=await load();if(ticket!==generation)return;parts=segment(d,text);for(const part of parts){if(!part.literal)part.selected=part.candidates[0]||null;}render();update();}catch(e){if(ticket===generation)message(e.message,true);}finally{if(ticket===generation)$('convert').disabled=false;}}
 $('convert').onclick=convert;$('result').addEventListener('input',reset);
 $('copyHanzi').onclick=async()=>{const text=$('hanzi').value;if(!text.trim()){message('還沒有可複製的漢字草稿。');return;}try{await navigator.clipboard.writeText(text);message('已複製！打開 LINE 或簡訊，長按訊息輸入處，再選「貼上」。傳送前請再核對一次文字。');}catch{message('無法自動複製，請長按下方文字選取並複製。',true);}};
 $('hanzi').addEventListener('input',()=>{translate();message('你正在手動修改草稿。再次選候選字會依選字結果重新組合。');});
 $('copyMandarin').onclick=async()=>{if(!$('mandarin').value.trim())return;try{await navigator.clipboard.writeText($('mandarin').value);$('mandarinStatus').textContent='已複製國語草稿！可到 LINE 或簡訊長按貼上。';}catch{$('mandarinStatus').textContent='請長按下方國語文字，選取並複製。';}};
 $('textExample').onclick=()=>{if($('mode').value!=='taigi'){message('請先切換到台語模式。');return;}$('result').value='Kin-á-li̍t beh tsia̍h siánn?';convert();};
 reset();return {reset,convert};
}
