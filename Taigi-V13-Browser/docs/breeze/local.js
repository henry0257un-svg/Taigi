import './sha.js'
import {configureWasm,initWhisper} from './index.js'
configureWasm({worker:false})
const size=1080732108,hash='60f25e3a21feca12ec082e6d36f08f94455d9900d6343f7fcb2906f71cc7c449'
const url='https://huggingface.co/doggy8088/Breeze-ASR-26-GGML/resolve/main/ggml-model-q5_0.bin'
const progress=message=>postMessage({message})
let engine
self.onmessage=async({data})=>{
 try{
 if(data.audio){
 const t=performance.now()
 const out=await engine.transcribeData(data.audio,{language:'zh',translate:false,beamSize:1,bestOf:1,temperature:0,temperatureInc:0,audioCtx:data.fast?'auto':0,maxThreads:Math.min(4,navigator.hardwareConcurrency||1)}).promise
 postMessage({text:out.result,seconds:((performance.now()-t)/1000).toFixed(1)})
 return
 }
 self.readVerified=async()=>{
 let cache,response,hit=false
 if(data.file)response=new Response(data.file)
 else{
 try{cache=await caches.open('breeze-q5-v1');response=await cache.match(url);hit=!!response}catch{}
 if(!hit)response=await fetch(url)
 }
 if(!response.ok)throw Error('下載失敗 '+response.status)
 const bytes=new Uint8Array(size),sha=self.sha256.create(),reader=response.body.getReader()
 let pos=0,last=-1
 for(;;){
 const {value,done}=await reader.read();if(done)break
 if(pos+value.length>size)throw Error('檔案太大')
 bytes.set(value,pos);sha.update(value);pos+=value.length
 const pct=Math.floor(100*pos/size)
 if(pct!==last){progress((hit||data.file?'讀取':'下載')+'及核對模型 '+pct+'%');last=pct}
 }
 if(pos!==size||sha.hex()!==hash){if(hit)await cache.delete(url);throw Error('檔案不完整或版本不符，請重新準備。')}
 if(!hit&&cache){progress('正在快取模型…');try{await cache.put(url,new Response(bytes))}catch{}}
 progress('模型核對完成，正在載入記憶體…')
 return {buffer:bytes.buffer}
 }
 engine=await initWhisper({filePath:url,useGpu:false})
 postMessage({ready:true})
 }catch(e){postMessage({error:String(e)})}
}
