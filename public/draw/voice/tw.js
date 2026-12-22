/* 이야기를 읽어 주는 AI 목소리: Supertonic 3 (Supertone Inc., 코드 MIT, 모델 OpenRAIL-M) + ONNX Runtime Web (MIT). 기기 안에서만 돌아가고 글을 밖으로 보내지 않는다. */
'use strict';
let S=null,opt=null;
const post=(m,t)=>self.postMessage(m,t||[]);
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function store(){try{return await caches.open('voice-1')}catch(e){return null}}
async function getFile(name,info,tick){
  const key=new URL('/__voice/'+info.sha.slice(0,16)+'/'+name,/^http/.test(self.location.origin)?self.location.origin:'https://voice.local').href;
  const c=await store();
  if(c){try{const h=await c.match(key);if(h){const b=new Uint8Array(await h.arrayBuffer());if(b.length===info.size){tick(info.size);return b}}}catch(e){}}
  const out=new Uint8Array(info.size);let at=0;
  for(const p of info.parts){
    let r,err;
    for(let k=0;k<3;k++){try{r=await fetch(opt.base+p);if(r.ok)break;err=new Error('받기 실패 '+r.status)}catch(e){err=e;r=null}await new Promise(z=>setTimeout(z,800*(k+1)))}
    if(!r||!r.ok)throw err;
    let u;
    if(opt.b64&&!info.raw){const t=await r.text();u=unb64(t.slice(t.indexOf('"')+1,t.lastIndexOf('"')))}else u=new Uint8Array(await r.arrayBuffer());
    if(at+u.length>info.size)throw new Error('목소리 파일 크기가 달라요');
    out.set(u,at);at+=u.length;tick(u.length);
  }
  if(at!==info.size||hex(await crypto.subtle.digest('SHA-256',out))!==info.sha)throw new Error('목소리 파일이 온전하지 않아요');
  if(c){try{await c.put(key,new Response(out))}catch(e){}}
  return out;
}
async function init(o){
  opt=o;importScripts(o.ort+'ort.wasm.min.js');
  ort.env.wasm.wasmPaths=o.ort;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;
  const total=Object.values(o.files).reduce((a,f)=>a+f.size,0);let got=0;
  const tick=n=>{got+=n;post({t:'load',v:got/total})};
  const F={};for(const n in o.files)F[n]=await getFile(n,o.files[n],tick);
  ort.env.wasm.wasmBinary=F['ort.wasm'];F['ort.wasm']=null;
  post({t:'warm'});
  const mk=async n=>{const s=await ort.InferenceSession.create(F[n],{executionProviders:['wasm'],graphOptimizationLevel:'all'});F[n]=null;return s};
  const dp=await mk('duration_predictor.onnx'),te=await mk('text_encoder.onnx'),ve=await mk('vector_estimator.onnx'),vo=await mk('vocoder.onnx');
  S={dp,te,ve,vo,idx:new Int32Array(F['unicode_indexer.bin'].slice().buffer),voice:F['voice.bin'].slice().buffer};
  post({t:'ready'});
}
function style(v){
  const n=10,off=48,a=50*256,b=8*16;
  return {ttl:new ort.Tensor('float32',new Float32Array(S.voice,off+v*a*4,a),[1,50,256]),dp:new ort.Tensor('float32',new Float32Array(S.voice,off+(n*a+v*b)*4,b),[1,8,16])};
}
function clean(t){
  t=t.normalize('NFKD').replace(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}\u200d\ufe0f]/gu,'').replace(/[–‑—]/g,'-').replace(/[_[\]|/#→←]/g,' ').replace(/[“”]/g,'"').replace(/[‘’´`]/g,"'").replace(/[♥☆♡©\\~]/g,'').replace(/\s+([,.!?;:])/g,'$1').replace(/\s+/g,' ').trim();
  if(!/[.!?;:,'")\]}…]$/.test(t))t+='.';
  return '<ko>'+t+'</ko>';
}
function chunks(t){
  const out=[];
  for(const s of t.replace(/\s+/g,' ').match(/[^.!?…]+[.!?…]*["'”’)]*\s*/g)||[]){
    let q=s.trim();if(!/[\p{L}\p{N}]/u.test(q))continue;
    while(q.length>110){let k=Math.max(q.lastIndexOf(' ',110),q.lastIndexOf(',',110)+1);if(k<30)k=110;out.push(q.slice(0,k).trim());q=q.slice(k).trim()}
    if(q)out.push(q);
  }
  return out;
}
async function one(text,v,speed,steps,prog){
  const ids=[...clean(text)].map(c=>{const k=c.codePointAt(0);return k<65536?S.idx[k]:-1}).filter(k=>k>=0);
  const L=ids.length,T=ort.Tensor,st=style(v);
  const ti=new T('int64',BigInt64Array.from(ids,BigInt),[1,L]),tm=new T('float32',new Float32Array(L).fill(1),[1,1,L]);
  const dur=(await S.dp.run({text_ids:ti,style_dp:st.dp,text_mask:tm})).duration.data[0]/speed;
  const emb=(await S.te.run({text_ids:ti,style_ttl:st.ttl,text_mask:tm})).text_emb;
  const n=Math.max(1,Math.ceil(dur*44100/3072)),D=144;
  let x=new Float32Array(D*n);for(let i=0;i<x.length;i++)x[i]=Math.sqrt(-2*Math.log(Math.max(1e-4,Math.random())))*Math.cos(2*Math.PI*Math.random());
  const lm=new T('float32',new Float32Array(n).fill(1),[1,1,n]),ts=new T('float32',new Float32Array([steps]),[1]);
  for(let k=0;k<steps;k++){x=(await S.ve.run({noisy_latent:new T('float32',x,[1,D,n]),text_emb:emb,style_ttl:st.ttl,latent_mask:lm,text_mask:tm,current_step:new T('float32',new Float32Array([k]),[1]),total_step:ts})).denoised_latent.data;prog((k+1)/(steps+1))}
  const w=(await S.vo.run({latent:new T('float32',x,[1,D,n])})).wav_tts.data;
  return w.slice(0,Math.min(w.length,Math.floor(dur*44100)));
}
async function say(m){
  const parts=chunks(m.text);if(!parts.length)throw new Error('읽을 글이 없어요');
  const gap=Math.round(44100*.3),ws=[];
  for(let i=0;i<parts.length;i++)ws.push(await one(parts[i],m.voice,m.speed||1,m.steps||8,p=>post({t:'say',id:m.id,v:(i+p)/parts.length})));
  const out=new Float32Array(ws.reduce((a,w)=>a+w.length+gap,-gap));let at=0,pk=.01;const marks=[];
  for(const w of ws){marks.push(at/44100);out.set(w,at);at+=w.length+gap;for(const y of w)pk=Math.max(pk,Math.abs(y))}
  const g=Math.min(4,.85/pk);for(let i=0;i<out.length;i++)out[i]*=g;
  post({t:'done',id:m.id,pcm:out,rate:44100,marks},[out.buffer]);
}
let q=Promise.resolve();
self.onmessage=e=>{const m=e.data;q=q.then(()=>m.t==='init'?init(m):say(m)).catch(x=>post({t:'err',id:m.id,at:m.t,msg:String(x&&x.message||x)}))};
