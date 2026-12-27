/* 사파리 15는 { } 블록 안의 함수가 바깥 const를 못 찾는다. 꼭 함수로 감쌀 것 */
(()=>{
const BOOKS=window.BOOKS;
const $=id=>document.getElementById(id);
const shelf=$('shelf'),reader=$('reader'),pagesEl=$('pages'),dotsEl=$('dots'),prev=$('prev'),next=$('next'),tip=$('tip');
const SPK='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path class="w1" d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="w2" d="M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const src=(b,i)=>`${b.dir}/${i?String(i).padStart(2,'0'):'cover'}.jpg`;
const ph=(b,i)=>`<div class="ph"><b>${b.scenes[i]}</b><small>그림 준비 중</small>${i?`<span class="n">그림 ${b.no}-${String(i).padStart(2,'0')}</span>`:''}</div>`;
const has=(b,i)=>b.art===true||(Array.isArray(b.art)&&b.art.includes(i));
const pic=(b,i)=>has(b,i)?`<img src="${src(b,i)}" alt="" ${i>1?'loading="lazy"':''} decoding="async">`:ph(b,i);

/* ---------- 책장 ---------- */
$('cards').innerHTML=`<div class="card paper"><div class="cv"><div class="ph"><b>드로잉 탐정단</b><small>첫 번째 사건은 종이책으로 읽어요</small></div></div><div class="meta"><div class="no">첫 번째 사건</div><h2>드로잉 탐정단</h2><div class="st">원작 그림책</div></div></div>`+
 BOOKS.map(b=>`<button class="card" data-b="${b.id}"><div class="cv">${has(b,0)?`<img src="${src(b,0)}" alt="">`:ph(b,0)}</div><div class="meta"><div class="no">${b.sub.replace('드로잉 탐정단, ','')}</div><h2>${b.title}</h2><div class="st">${b.story.length-1}장${b.art===true?'':' · 그림 준비 중'}</div></div></button>`).join('');
$('cards').addEventListener('click',e=>{const c=e.target.closest('[data-b]');if(c)location.hash=c.dataset.b});
$('back').addEventListener('click',()=>{location.hash='shelf'});

/* ---------- 읽어 주기 ---------- */
const synth=window.speechSynthesis;let talking=-1,token=0;
/* 음높이를 크게 바꾸면 기계음처럼 들려서, 인물 차이는 남녀 목소리와 작은 높낮이·빠르기로만 냅니다 */
const VO={narr:{p:1,r:.95,g:'f'},suri:{p:1.12,r:1,g:'f'},chan:{p:1.08,r:.98,g:'m'},dong:{p:1,r:.92,g:'m'},granny:{p:.92,r:.88,g:'f'},cobbler:{p:.88,r:.88,g:'m'},painter:{p:.92,r:.9,g:'m'},minho:{p:.9,r:.88,g:'m'},boy:{p:1.1,r:1,g:'m'},dog:{p:1.2,r:1.05,g:'f'},pup:{p:1.08,r:.98,g:'f'},soi:{p:1.15,r:.97,g:'f'},aunt:{p:1.02,r:.95,g:'f'},grandpa:{p:.88,r:.86,g:'m'},uncle:{p:.97,r:.96,g:'m'},bride:{p:1.06,r:.95,g:'f'},little:{p:1.18,r:.95,g:'f'}};
const MALE=/injoon|minsu|hyunsu|bongjin|gookmin|jian|seoyeon_m|male|남성/i;
const score=v=>(/natural|neural|online/i.test(v.name)?4:0)+(/google/i.test(v.name)?2:0)+(/yuna|sunhi|heami|injoon|hyunsu/i.test(v.name)?1:0)+(v.localService?0:1);
const pickVoice=g=>{const ko=synth.getVoices().filter(v=>/^ko/i.test(v.lang));if(!ko.length)return null;const m=ko.filter(v=>MALE.test(v.name)),f=ko.filter(v=>!MALE.test(v.name));const pref=v=>v.slice().sort((a,b)=>score(b)-score(a))[0];return g==='m'&&m.length?pref(m):pref(f.length?f:ko)};
if(synth&&synth.getVoices)synth.getVoices();
const plain=t=>t.replace(/<[^>]+>/g,'').replace(/……/g,'…').replace(/[‘’]/g,'').trim();
const showTip=m=>{tip.textContent=m;tip.style.display='block';clearTimeout(tip._t);tip._t=setTimeout(()=>tip.style.display='none',4000)};
const setBtns=()=>document.querySelectorAll('.spk').forEach(b=>{const on=+b.dataset.i===talking;b.classList.toggle('playing',on);b.querySelector('span').textContent=on?'멈추기':'읽어 주기'});
const lit=(i,j)=>{document.querySelectorAll('.txt p.reading').forEach(p=>p.classList.remove('reading'));if(j>=0&&pages[i]){const p=pages[i].querySelectorAll('.txt p')[j];if(p)p.classList.add('reading')}};
function stopTalk(){if(synth&&talking>=0){talking=-1;token++;synth.cancel();lit(0,-1);setBtns()}}
function segs(i){
 const N=book.narr||'narr';
 if(i===0)return [{who:'narr',p:-1,t:`${book.title}. ${book.sub}.`}];
 const out=[];let q=0;
 book.story[i].forEach((line,j)=>{
  if(line.includes('class="sfx"')){out.push({who:/낑|멍/.test(line)?'dog':N,p:j,t:plain(line)});return}
  plain(line).split(/("[^"]*")/).forEach(part=>{part=part.trim();if(!part)return;
   if(part.startsWith('"'))out.push({who:book.who[i][q++]||N,p:j,t:part.slice(1,-1)});
   else out.push({who:N,p:j,t:part})});
 });
 const merged=[];out.forEach(sg=>{const l=merged[merged.length-1];if(l&&l.who===sg.who&&l.p===sg.p)l.t+=' '+sg.t;else merged.push({...sg})});
 return merged;
}
function talk(i){
 if(!synth||!window.SpeechSynthesisUtterance){showTip('이 브라우저에서는 읽어 주기를 쓸 수 없어요.');return}
 if(talking===i){stopTalk();return}
 synth.cancel();const me=++token;talking=i;setBtns();
 const list=segs(i),N0=book.narr||'narr';let k=0;
 const step=()=>{
  if(me!==token)return;
  if(k>=list.length){talking=-1;lit(0,-1);setBtns();return}
  const sg=list[k++],vo=VO[sg.who]||VO.narr,u=new SpeechSynthesisUtterance(sg.t);
  u.lang='ko-KR';const v=pickVoice(vo.g);if(v)u.voice=v;u.pitch=vo.p;u.rate=vo.r;
  u.onstart=()=>{if(me===token)lit(i,sg.p)};
  u.onend=()=>setTimeout(step,sg.who===N0?180:260);
  u.onerror=e=>{if(me===token&&e.error!=='interrupted'&&e.error!=='canceled')step()};
  synth.speak(u);
 };
 step();
 setTimeout(()=>{if(me===token&&!synth.speaking&&!pickVoice('f'))showTip('기기에 한국어 음성이 없으면 소리가 나지 않을 수 있어요.')},1500);
}

/* ---------- 책 펼치기 ---------- */
let book=null,pages=[],dots=[],cur=0;
const key=()=>'jj-'+book.id+'-page';
function open(b,start){
 stopTalk();book=b;document.title=b.title;
 const n=b.story.length-1;
 pagesEl.innerHTML=b.story.map((s,i)=>{
  if(i===0)return `<section class="page cover" aria-label="표지"><div class="spread"><div class="pic">${pic(b,0)}<h1>${b.title.replace('과 ','과<br>')}</h1><div class="by">${b.sub}</div><button class="spk on-cover" data-i="0" aria-label="제목 읽어 주기">${SPK}<span>읽어 주기</span></button></div></div></section>`;
  const body=s.map(t=>t.startsWith('<span')?`<p>${t}</p>`:`<p class="${t.startsWith('"')?'say':''}">${t.replace(/"([^"]*)"/g,'“$1”')}</p>`).join('');
  return `<section class="page" aria-label="${i}쪽"><div class="spread"><div class="pic">${pic(b,i)}</div><div class="txt">${body}<div class="foot"><button class="spk" data-i="${i}" aria-label="이 장 읽어 주기">${SPK}<span>읽어 주기</span></button><span class="num">${i} / ${n}</span></div></div></div></section>`;
 }).join('');
 dotsEl.innerHTML=b.story.map(()=>'<i></i>').join('');
 pages=[...pagesEl.children];dots=[...dotsEl.children];
 shelf.hidden=true;reader.hidden=false;
 if(start==null){start=0;try{start=+localStorage.getItem(key())||0}catch(e){}}
 cur=-1;requestAnimationFrame(()=>{pagesEl.scrollLeft=pages[Math.min(start,pages.length-1)].offsetLeft;mark()});
}
function close(){stopTalk();book=null;reader.hidden=true;shelf.hidden=false;document.title='지원지태 그림책';pagesEl.innerHTML=''}
const go=i=>{if(!book)return;i=Math.max(0,Math.min(pages.length-1,i));pagesEl.scrollTo({left:pages[i].offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};
const mark=()=>{if(!book)return;const was=cur;cur=Math.round(pagesEl.scrollLeft/pagesEl.clientWidth);if(was!==cur&&was>=0)stopTalk();dots.forEach((d,i)=>d.classList.toggle('on',i===cur));prev.disabled=cur===0;$('first').disabled=cur===0;$('first').classList.toggle('end',cur===pages.length-1);next.disabled=cur===pages.length-1;try{localStorage.setItem(key(),cur)}catch(e){}};
pagesEl.addEventListener('click',e=>{const b=e.target.closest('.spk');if(b)talk(+b.dataset.i)});
pagesEl.addEventListener('scroll',()=>{clearTimeout(pagesEl._t);pagesEl._t=setTimeout(mark,60)});
prev.addEventListener('click',()=>go(cur-1));$('first').addEventListener('click',()=>go(0));next.addEventListener('click',()=>go(cur+1));
addEventListener('keydown',e=>{if(!book)return;if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown'){e.preventDefault();go(cur+1)}if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(cur-1)}if(e.key==='Escape')location.hash='shelf'});
addEventListener('resize',()=>{if(book&&pages[cur])pagesEl.scrollLeft=pages[cur].offsetLeft});
function route(){
 const m=location.hash.match(/^#(b\d+)(?:-p(\d+))?$/),b=m&&BOOKS.find(x=>x.id===m[1]);
 if(b){if(book!==b)open(b,m[2]!=null?+m[2]:null);else if(m[2]!=null)go(+m[2])}else close();
}
addEventListener('hashchange',route);route();
})();
