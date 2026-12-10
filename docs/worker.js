let pipeline,mode;
self.onmessage=async({data})=>{try{if(data.type==='load'){
 mode=data.mode||'taigi';
 if(mode==='taigi'){const {loadTaigi}=await import('./taigi-engine.js?v=5');pipeline=await loadTaigi();}
 else{const {pipeline:create,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1;const base=await create('automatic-speech-recognition','Xenova/whisper-tiny',{device:'wasm',dtype:'q8',progress_callback:p=>postMessage({type:'progress',status:p.status,file:p.file,progress:p.progress})});pipeline=audio=>base(audio,{language:'chinese',task:'transcribe',max_new_tokens:96});}
 postMessage({type:'ready',mode});
}else if(data.type==='run'){
 if(!pipeline)throw Error('請先載入模型');postMessage({type:'stage',text:mode==='taigi'?'正在處理聲音特徵…':'正在辨識國語文字…'});const start=performance.now();const result=await pipeline(data.audio);postMessage({type:'result',text:result.text,timings:result.timings,truncated:!!result.truncated,seconds:(performance.now()-start)/1000});
}}catch(e){postMessage({type:'error',message:e.message||String(e)});}};
