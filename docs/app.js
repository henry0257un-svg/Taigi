import {initHanzi} from './hanzi-ui.mjs?v=9';
const hanzi=initHanzi();
const $=id=>document.getElementById(id);let worker=null,ready=false,busy=false,loading=false,recorder=null,stream=null,blob=null,url=null,interval=null,deadline=null,workerTimeout=null,start=0,requesting=false;
const logs=[`時間：${new Date().toISOString()}`,`裝置：${navigator.userAgent}`,'版本：09 自動選字與國語參考','模型：OpenVoiceOS/whisper-small-nan-tw-pinyin-onnx INT8 / WASM 自動選擇運算核心'];
function log(s){logs.push(s);$('log').textContent=logs.join('\n');}log('頁面已開啟');
function status(id,text,error=false){$(id).textContent=text;$(id).classList.toggle('error',error)}
const supported=!!(isSecureContext&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
const checks=[['安全連線',isSecureContext?'可使用':'需要 HTTPS'],['麥克風介面',supported?'可測試（尚未授權）':'不支援'],['AI 基礎運算',typeof WebAssembly==='object'?'支援 WASM（需實測）':'不支援']];
for(const [k,v]of checks){const li=document.createElement('li');const name=document.createElement('span');name.textContent=k;const value=document.createElement('strong');value.textContent=v;li.append(name,value);$('checks').append(li);log(`${k}：${v}`)}
$('readyBadge').textContent=supported?'等待實測':'環境受限';
let activityTimer=null,activityStarted=0;
function stopActivity(){clearInterval(activityTimer);activityTimer=null;$('recognitionActivity').hidden=true;$('result').removeAttribute('aria-busy');}
function startActivity(){stopActivity();activityStarted=performance.now();$('recognitionActivity').hidden=false;$('recognitionStage').textContent='正在準備錄音…';$('recognitionElapsed').textContent='已等待 0 秒';$('result').setAttribute('aria-busy','true');activityTimer=setInterval(()=>{$('recognitionElapsed').textContent=`已等待 ${Math.floor((performance.now()-activityStarted)/1000)} 秒`;},250);}
function updateGuide(){
 const recording=recorder?.state==='recording';
 let instruction='先按「準備語音工具」，等待準備完成。';
 if(loading)instruction='正在準備語音工具。第一次下載會比較久，請保持網路連線與頁面開啟。';
 else if(busy)instruction='正在把聲音變成文字。通常要等數十秒，請看下方等待秒數，先不要關掉頁面。';
 else if(requesting)instruction='如果手機詢問麥克風權限，請按「允許」。';
 else if(recording)instruction='現在正在錄音。請說一句台語，說完按「停止錄音」。15 秒後也會自動停止。';
 else if($('result').value.trim())instruction='文字已經出現。往下核對並選漢字，再按「複製漢字草稿」。';
 else if(blob&&ready)instruction='錄音好了！可以先按播放聽看看，再按「把錄音變成文字」。';
 else if(blob)instruction='錄音已保留。請先按「準備語音工具」，準備好就能把錄音變成文字。';
 else if(ready)instruction='工具準備好了。按「開始錄音」，說一句台語，說完再按一次停止。';
 if($('nextStep').textContent!==instruction)$('nextStep').textContent=instruction;
 $('recordAction').textContent=recording?'停止錄音':blob?'重新錄音':'開始錄音';
}
function sync(){updateGuide();if(!busy)stopActivity();$('transcribe').textContent=busy?'辨識中，請稍候…':'把錄音變成文字';const rec=recorder?.state==='recording';$('record').disabled=!supported||busy||requesting;$('mode').disabled=busy||requesting||rec;$('load').disabled=loading||ready||busy;$('transcribe').disabled=!ready||!blob||busy||rec||requesting;$('clear').disabled=busy||rec||requesting;$('sample').disabled=busy||rec||requesting;$('cancel').hidden=!worker;$('load').textContent=ready?'準備好了':loading?'正在準備，請稍候…':'準備語音工具';}
function dispose(){clearTimeout(workerTimeout);worker?.terminate();worker=null;ready=false;busy=false;loading=false;$('progress').hidden=true;sync()}
$('load').onclick=()=>{if(worker)dispose();loading=true;status('modelStatus','正在連線下載模型，請保持頁面開啟…');$('progress').hidden=false;$('progress').removeAttribute('value');worker=new Worker('./worker.js?v=8',{type:'module'});sync();log('開始載入模型：'+$('mode').value);workerTimeout=setTimeout(()=>{dispose();status('modelStatus','載入超過 5 分鐘，已停止。請確認網路並重試。',true);log('模型載入逾時')},300000);
worker.onerror=()=>{dispose();status('modelStatus','模型程式載入失敗，請檢查網路或瀏覽器限制後重試。',true);log('Worker 載入失敗')};
worker.onmessage=({data:d})=>{if(d.type==='runtime'){log(`運算核心：${d.threads}；跨來源隔離：${self.crossOriginIsolated}`);}else if(d.type==='stage'){if(busy)$('recognitionStage').textContent=d.text;}else if(d.type==='progress'){status('modelStatus',`${d.file||'模型'}：${Number.isFinite(d.progress)?Math.round(d.progress)+'%':d.status||'準備中'}`);if(Number.isFinite(d.progress)){$('progress').max=100;$('progress').value=d.progress;}}else if(d.type==='ready'){clearTimeout(workerTimeout);ready=true;loading=false;$('progress').hidden=true;status('modelStatus',$('mode').value==='taigi'?'台語模型已就緒，請說台語；結果是台羅拼音。':'國語效能測試模型已就緒。');log('模型載入成功');sync()}else if(d.type==='result'){clearTimeout(workerTimeout);busy=false;status('modelStatus',$('mode').value==='taigi'?'台語模型已就緒，請說台語；結果是台羅拼音。':'國語效能測試模型已就緒。');$('result').value=d.text?.trim()||'';hanzi.reset();if($('mode').value==='taigi')hanzi.convert();status('resultStatus',d.text?.trim()?`辨識完成，耗時 ${d.seconds.toFixed(1)} 秒。請自行核對文字。`:'未辨識出文字，請重新錄音。');if(d.truncated)status('resultStatus',`耗時 ${d.seconds.toFixed(1)} 秒；已達輸出上限，內容可能不完整，請用更短的句子重試。`,true);log(`辨識完成：${d.seconds.toFixed(1)} 秒；截斷=${!!d.truncated}`);if(d.timings)log(`分段耗時：特徵處理 ${d.timings.features.toFixed(1)} 秒；聲音編碼 ${d.timings.encoder.toFixed(1)} 秒；文字解碼 ${d.timings.decoder.toFixed(1)} 秒；輸出 token ${d.timings.tokens}`);sync()}else if(d.type==='error'){log(`模型錯誤：${d.message}`);status('modelStatus',`載入或辨識失敗：${d.message}`,true);status('resultStatus','未產生辨識結果。可重新載入模型後再試。',true);dispose()}};worker.postMessage({type:'load',mode:$('mode').value})};
$('stopRecognition').onclick=()=>$('cancel').click();
$('cancel').onclick=()=>{dispose();status('modelStatus','已停止。錄音仍保留，請按「準備語音工具」後再辨識。');status('resultStatus','');log('使用者停止模型')};
function stop(){if(recorder?.state==='recording')recorder.stop();clearInterval(interval);clearTimeout(deadline);stream?.getTracks().forEach(t=>t.stop());$('record').classList.remove('live');$('record').setAttribute('aria-label','開始錄音');$('recordLabel').textContent='點一下，重新錄音';sync()}
$('record').onclick=async()=>{if(recorder?.state==='recording'){stop();return}if((blob||$('result').value.trim()||$('hanzi').value.trim())&&!window.confirm('重新錄音會取代這次錄音與文字。重要的文字請先複製。要重新錄音嗎？'))return;window.speechSynthesis?.cancel();requesting=true;sync();status('recordStatus','請允許使用麥克風。');try{stream=await navigator.mediaDevices.getUserMedia({audio:true});const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(m=>MediaRecorder.isTypeSupported(m));recorder=new MediaRecorder(stream,mime?{mimeType:mime}:{});const chunks=[];blob=null;if(url)URL.revokeObjectURL(url);$('audio').hidden=true;$('audio').removeAttribute('src');$('result').value='';hanzi.reset();status('resultStatus','');recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{blob=new Blob(chunks,{type:recorder.mimeType});if(!blob.size){blob=null;status('recordStatus','沒有收到音訊，請重新錄音。',true)}else{url=URL.createObjectURL(blob);$('audio').src=url;$('audio').hidden=false;status('recordStatus','錄音完成。按播放可聽自己的聲音，確認後按「把錄音變成文字」。');log(`錄音完成：${blob.type}，${blob.size} bytes`)}sync()};recorder.onerror=()=>{stop();status('recordStatus','錄音失敗，請重新整理後再試。',true)};recorder.start();start=Date.now();$('timer').textContent='00:00 / 00:15';interval=setInterval(()=>{$('timer').textContent=`00:${String(Math.min(15,Math.floor((Date.now()-start)/1000))).padStart(2,'0')} / 00:15`},200);deadline=setTimeout(stop,15000);$('record').classList.add('live');$('record').setAttribute('aria-label','停止錄音');$('recordLabel').textContent='正在錄音，點一下停止';status('recordStatus','保持頁面開啟，最多錄製 15 秒。');log('麥克風授權成功')}catch(e){stream?.getTracks().forEach(t=>t.stop());status('recordStatus',e.name==='NotAllowedError'?'麥克風未獲允許。請到 Safari 的網站設定允許麥克風後重試。':`無法錄音：${e.message}`,true);log(`錄音錯誤：${e.name}`)}finally{requesting=false;sync()}};
$('transcribe').onclick=async()=>{busy=true;sync();startActivity();const activeWorker=worker;$('result').value='';hanzi.reset();status('resultStatus','正在這台裝置上辨識，請保持頁面開啟…');let ctx;try{const AudioCtx=window.AudioContext||window.webkitAudioContext;ctx=new AudioCtx();await ctx.resume();const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());if(worker!==activeWorker)return;if(buffer.duration<0.4)throw Error('錄音太短，請至少錄製 1 秒');const off=new OfflineAudioContext(1,Math.ceil(Math.min(15,buffer.duration)*16000),16000);const source=off.createBufferSource();source.buffer=buffer;source.connect(off.destination);source.start();const rendered=await off.startRendering();if(worker!==activeWorker)return;const pcm=rendered.getChannelData(0);let energy=0;for(const n of pcm)energy+=n*n;if(Math.sqrt(energy/pcm.length)<0.001)throw Error('錄音幾乎沒有聲音，請靠近麥克風重錄');workerTimeout=setTimeout(()=>{dispose();status('resultStatus','辨識超過 3 分鐘，已停止。此裝置可能不適合目前模型。',true);log('辨識逾時')},180000);worker.postMessage({type:'run',audio:pcm},[pcm.buffer]);log(`開始辨識：${buffer.duration.toFixed(1)} 秒錄音`)}catch(e){if(worker!==activeWorker)return;busy=false;status('resultStatus',`無法辨識：${e.message}`,true);log(`音訊處理失敗：${e.message}`);sync()}finally{if(ctx)await ctx.close()}};
async function copy(text,id){try{if(!text.trim()){status(id,'目前沒有可複製的內容。');return}await navigator.clipboard.writeText(text);status(id,'已複製。')}catch{status(id,'無法自動複製，請長按選取文字後複製。',true)}}
$('copy').onclick=()=>copy($('result').value,'resultStatus');$('report').onclick=()=>copy(logs.join('\n'),'reportStatus');$('clear').onclick=()=>{if((blob||$('result').value.trim()||$('hanzi').value.trim())&&!window.confirm('要清除這次錄音與文字嗎？重要的文字請先複製。'))return;blob=null;if(url)URL.revokeObjectURL(url);url=null;$('audio').hidden=true;$('audio').removeAttribute('src');$('result').value='';hanzi.reset();$('timer').textContent='00:00 / 00:15';status('recordStatus','已清除錄音。');status('resultStatus','');sync()};document.addEventListener('visibilitychange',()=>{if(document.hidden&&recorder?.state==='recording')stop()});window.addEventListener('pagehide',()=>{stop();worker?.terminate();if(url)URL.revokeObjectURL(url)});sync();

$('mode').onchange=()=>{dispose();const taigi=$('mode').value==='taigi';$('result').value='';hanzi.reset();status('resultStatus','');status('modelStatus','模式已切換，請重新載入模型。');$('modeHint').textContent=taigi?'請說台語，先取得拼音，再到下方選漢字。建議先錄 3～5 秒。':'這是原本的國語效能測試，不是台語辨識。';$('sampleHint').textContent=taigi?'台語短句測試：「你好」、「食飽未」。':'國語測試句：「今天的天氣很好。」';$('outputLabel').textContent=taigi?'台語模型輸出的台羅拼音，可自行修改':'通用模型輸出的國語文字，可自行修改';log('切換模式：'+$('mode').value);};

$('sample').onclick=async()=>{requesting=true;sync();try{const res=await fetch('./sample.wav');if(!res.ok)throw Error('範例下載失敗');blob=await res.blob();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);$('audio').src=url;$('audio').hidden=false;$('result').value='';hanzi.reset();status('resultStatus','');status('recordStatus','範例已載入，可播放或辨識。參考答案不會傳給模型。');log('載入範例：一刀兩斷；參考 it-to-lióng-tuān');}catch(e){status('recordStatus',e.message,true)}finally{requesting=false;sync()}};

$('largeType').onclick=()=>{
 const enlarged=document.documentElement.classList.toggle('extraLarge');
 $('largeType').setAttribute('aria-pressed',String(enlarged));
 $('largeType').textContent=enlarged?'恢復大字':'字再大一點';
 try{localStorage.setItem('taigi-large-type',String(enlarged));}catch{}
};
try{if(localStorage.getItem('taigi-large-type')==='true')$('largeType').click();}catch{}
$('readGuide').onclick=()=>{
 if(!('speechSynthesis' in window)){status('speechStatus','這台裝置無法唸出提示，請看上方文字。');return;}
 if(busy||recorder?.state==='recording'){status('speechStatus','請在錄音或辨識結束後，再聽操作提示。');return;}
 window.speechSynthesis.cancel();
 const speech=new SpeechSynthesisUtterance($('nextStep').textContent);
 speech.lang='zh-TW';speech.rate=0.85;
 speech.onerror=()=>status('speechStatus','提示無法播放，請確認手機音量，或看上方文字。');
 speech.onend=()=>status('speechStatus','提示已唸完。');
 window.speechSynthesis.speak(speech);status('speechStatus','正在用國語唸操作提示…');
};
