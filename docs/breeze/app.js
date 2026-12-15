const $=id=>document.getElementById(id)
let clip,rec,link,tick,stopAt,job,ready=false
const say=t=>$('info').textContent=t
function clock(label){
 clearInterval(tick);$('wait').hidden=!label
 if(label){const start=performance.now();const show=()=>$('timer').textContent=label+' '+Math.floor((performance.now()-start)/1000)+' 秒';show();tick=setInterval(show,500)}
}
function controls(busy=false){
 $('pick').disabled=busy||!ready;$('record').disabled=busy||!ready;$('send').hidden=!clip||busy||!ready;$('clear').disabled=busy
 $('result').readOnly=busy;$('copy').disabled=busy||!$('result').value.trim()
 $('read').disabled=busy
}
let engine
const convert=OpenCC.Converter({from:'cn',to:'tw'})
function request(payload){
 return new Promise((resolve,reject)=>{
 engine.onerror=e=>reject(Error(e.message||'瀏覽器無法載入，請改用電腦。'))
 engine.onmessage=({data})=>data.message?say(data.message):data.error?reject(Error(data.error)):resolve(data)
 if(job.signal.aborted){reject(Error('已取消'));return}
 engine.postMessage(payload)
 job.signal.onabort=()=>{engine.terminate();ready=false;$('setup').hidden=false;reject(Error('已停止，請重新準備模型。'))}
 })
}
async function connect(file){
 job=new AbortController();controls(true);clock('準備中');$('setup').hidden=true;$('cancel').hidden=false
 try{
 say('正在啟動裝置端辨識…')
 engine=new Worker('./local.js',{type:'module'})
 await request({file});ready=true;say('準備好了。請錄音或選擇先前的錄音檔。')
 }catch(e){engine?.terminate();say('無法準備。可改用手動選檔或電腦。'+e.message);$('setup').hidden=false}
 finally{clock();controls();$('cancel').hidden=true}
}
$('fetch').onclick=()=>connect()
$('model').onchange=e=>{const f=e.target.files[0];if(f)connect(f);e.target.value=''}
$('pick').onchange=e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f||((clip||$('result').value)&&!confirm('取代現有錄音和文字嗎？')))return
 reset();clip=f;$('audio').src=link=URL.createObjectURL(f);$('audio').hidden=false;controls();say('按「在本機辨識」開始。')
}
const ok=isSecureContext&&window.Worker&&window.WebAssembly&&window.AudioContext&&window.OfflineAudioContext&&window.MediaRecorder&&navigator.mediaDevices?.getUserMedia
$('setup').hidden=!ok;clock();controls()
say(ok?'基本功能可用，記憶體仍需實測。請先準備模型。':'請用 HTTPS 網址在新版 Chrome 或 Safari 開啟。')
$('record').onclick=async()=>{
 if(rec?.state==='recording'){rec.stop();$('record').disabled=true;return}
 if((clip||$('result').value)&&!confirm('重新錄音會清除目前內容，確定嗎？'))return
 window.speechSynthesis?.cancel();$('audio').pause();controls(true);let stream
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 rec=new MediaRecorder(stream);let chunks=[]
 rec.ondataavailable=e=>chunks.push(e.data)
 rec.onstop=()=>{
 clearTimeout(stopAt);clock();stream.getTracks().forEach(t=>t.stop())
 clip=new Blob(chunks,{type:rec.mimeType})
 if(!clip.size){reset();say('沒有錄到聲音，請重錄。');return}
 $('audio').src=link=URL.createObjectURL(clip);$('audio').hidden=false
 $('record').textContent='重新錄音';say('可以先播放確認，再按「在本機辨識」。');controls()
 }
 rec.start();reset();controls(true);$('record').disabled=false;$('record').textContent='停止錄音'
 say('請開始說台語，說完按「停止錄音」。');clock('錄音中')
 stopAt=setTimeout(()=>{if(rec.state==='recording')rec.stop()},15000)
 }catch{stream?.getTracks().forEach(t=>t.stop());controls();say('請用 Safari 或 Chrome 直接開啟網站，允許麥克風後重試。')}
}
$('send').onclick=async()=>{
 if($('result').value&&!confirm('再次辨識會取代目前文字，確定嗎？'))return
 const start=performance.now();job=new AbortController();const signal=job.signal
 const timeout=setTimeout(()=>job.abort(),300000)
 controls(true);$('audio').pause();$('cancel').hidden=false;clock('已等待');say('正在辨識，請保持畫面開啟。')
 let ctx
 try{
 ctx=new AudioContext();const buf=await ctx.decodeAudioData(await clip.arrayBuffer())
 if(buf.duration<.4)throw Error('錄音太短，請重錄。')
 if(buf.duration>16)throw Error('錄音超過限制，請重錄短一點。')
 const off=new OfflineAudioContext(1,Math.ceil(buf.duration*16000),16000)
 const src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start()
 const pcm=(await off.startRendering()).getChannelData(0)
 const data=await request({audio:pcm,fast:$('fast').checked})
 data.text=convert(data.text.trim())
 if(!data.text)throw Error('沒有聽清楚，請再說一次。')
 $('result').value=data.text;$('timing').textContent='總共 '+((performance.now()-start)/1000).toFixed(1)+' 秒，其中模型辨識 '+data.seconds+' 秒。'
 say('完成了！請核對下方文字。');$('result').scrollIntoView({block:'center'})
 }catch(e){say(signal.aborted?'已停止，請重新準備模型。':e.message)}
 finally{clearTimeout(timeout);ctx?.close();clock();$('cancel').hidden=true;controls()}
}
$('cancel').onclick=()=>job.abort()
$('clear').onclick=()=>{if(confirm('確定清除錄音與文字嗎？')){reset();say('已清除，可以重新錄音。')}}
$('result').oninput=()=>{$('copy').disabled=!$('result').value.trim();$('note').textContent=''}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('result').value);$('note').textContent='已複製，到 LINE 長按輸入欄再貼上。'}catch{$('result').select();$('note').textContent='請長按選取的文字，點「複製」。'}}
$('size').onclick=()=>{$('size').textContent=document.documentElement.classList.toggle('extraLarge')?'回到原字級':'字再大一點'}
$('read').hidden=!window.speechSynthesis
$('read').onclick=()=>{const s=new SpeechSynthesisUtterance($('info').textContent);s.lang='zh-TW';speechSynthesis.cancel();speechSynthesis.speak(s)}

function reset(){
 if(link)URL.revokeObjectURL(link)
 clip=link=null;$('audio').removeAttribute('src');$('audio').hidden=true;$('result').value=''
 $('timing').textContent=$('note').textContent='';$('record').textContent='開始錄音';controls()
}
