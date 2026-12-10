// OpenVoiceOS export of linshoufan's Whisper Small Taiwanese.
// Apache-2.0. Decoder follows the exported Optimum merged-cache contract.
const BASE='https://huggingface.co/OpenVoiceOS/whisper-small-nan-tw-pinyin-onnx/resolve/2c70344b81e8e0ef3f20a8fcc556e399bd5e6e16/int8/';
const progress=(file,status,value)=>postMessage({type:'progress',file,status,progress:value});
async function download(file){
 const url=BASE+file;let cache;try{cache=await caches.open('taigi-model-v1');const hit=await cache.match(url);if(hit){progress(file,'讀取快取');return new Uint8Array(await hit.arrayBuffer());}}catch{}
 const response=await fetch(url);if(!response.ok)throw Error(`${file}：HTTP ${response.status}`);
 const total=Number(response.headers.get('content-length'));const reader=response.body.getReader();const chunks=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);size+=value.length;progress(file,`已下載 ${(size/1e6).toFixed(1)} MB`,total?size/total*100:undefined);}
 const result=new Uint8Array(size);let offset=0;for(const c of chunks){result.set(c,offset);offset+=c.length;}chunks.length=0;
 if(cache)try{await cache.put(url,new Response(result,{headers:{'Content-Type':'application/octet-stream'}}));}catch{progress(file,'快取空間不足，本次仍可使用');}
 return result;
}
export async function loadTaigi(){
 const ort=await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.wasm.min.mjs');
 const threads=self.crossOriginIsolated && typeof SharedArrayBuffer!=='undefined'?Math.min(4,Math.max(1,navigator.hardwareConcurrency||1)):1;
 ort.env.wasm.numThreads=threads;postMessage({type:'runtime',threads});ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
 const {AutoProcessor,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');env.allowLocalModels=false;
 // Standard Whisper small uses the same 80-bin feature extractor as tiny; no tiny weights are loaded.
 const processor=await AutoProcessor.from_pretrained('Xenova/whisper-tiny');
 const vocab=JSON.parse(new TextDecoder().decode(await download('vocab.json')));
 const added=JSON.parse(new TextDecoder().decode(await download('added_tokens.json')));Object.assign(vocab,added);
 const inv=Object.fromEntries(Object.entries(vocab).map(([k,v])=>[v,k]));
 const bytes=[...Array(94)].map((_,i)=>i+33).concat([...Array(12)].map((_,i)=>i+161),[...Array(82)].map((_,i)=>i+174));const unicode=[...bytes];let n=0;for(let i=0;i<256;i++)if(!bytes.includes(i)){bytes.push(i);unicode.push(256+n++);}const byteMap=Object.fromEntries(unicode.map((v,i)=>[String.fromCharCode(v),bytes[i]]));
 async function session(name){const graph=name==='encoder_model_int8'?new Uint8Array(await (await fetch('./models/encoder-wasm.onnx')).arrayBuffer()):await download(name+'.onnx');const weights=await download(name+'.onnx.data');progress(name,'正在初始化，請稍候');return await ort.InferenceSession.create(graph,{executionProviders:['wasm'],externalData:[{path:name+'.onnx.data',data:weights}],graphOptimizationLevel:'all'});}
 const encoder=await session('encoder_model_int8');const decoder=await session('decoder_model_merged_int8');
 const decode=ids=>{const chars=ids.map(id=>inv[id]||'').filter(s=>!s.startsWith('<|')).join('');return new TextDecoder().decode(Uint8Array.from([...chars].map(c=>byteMap[c]))).trim();};
 return async audio=>{
  const started=performance.now();const features=await processor(audio);const featured=performance.now();const input=new ort.Tensor('float32',features.input_features.data,features.input_features.dims);progress('台語辨識','正在分析聲音');postMessage({type:'stage',text:'正在分析聲音…（這一步較久）'});
  const encoded=await encoder.run({input_features:input});input.dispose();const hidden=encoded.last_hidden_state;const encodedAt=performance.now();postMessage({type:'stage',text:'正在產生台羅拼音…'});
  let state={};for(const name of decoder.inputNames)if(name.startsWith('past_key_values.'))state[name]=new ort.Tensor('float32',new Float32Array(0),[0,12,0,64]);
  const ids=[vocab['<|startoftranscript|>'],vocab['<|zh|>'],vocab['<|transcribe|>'],vocab['<|notimestamps|>']];let truncated=true;
  try{for(let step=0;step<96;step++){
   const tokens=step?[ids.at(-1)]:ids;const tokenTensor=new ort.Tensor('int64',BigInt64Array.from(tokens.map(BigInt)),[1,tokens.length]);const cacheFlag=new ort.Tensor('bool',new Uint8Array([step?1:0]),[1]);
   const out=await decoder.run({input_ids:tokenTensor,encoder_hidden_states:hidden,use_cache_branch:cacheFlag,...state});tokenTensor.dispose();cacheFlag.dispose();
   const values=out.logits.data;const width=out.logits.dims.at(-1);const begin=values.length-width;let best=0;for(let i=1;i<width;i++)if(values[begin+i]>values[begin+best])best=i;
   out.logits.dispose();for(const key of Object.keys(state)){const next=out[key.replace('past_key_values.','present.')];if(next.dims[0]){state[key].dispose();state[key]=next;}else next.dispose();}
   ids.push(best);if(best===vocab['<|endoftext|>']){truncated=false;break;}if(step%8===0)progress('台語辨識',`正在產生拼音（${step+1}）`);
  }return {text:decode(ids),truncated,timings:{features:(featured-started)/1000,encoder:(encodedAt-featured)/1000,decoder:(performance.now()-encodedAt)/1000,tokens:ids.length-4}};}finally{hidden.dispose();for(const t of Object.values(state))t.dispose();}
 };
}
