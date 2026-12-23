const paper=$('wood'),board=$('surface'),ctx=board.getContext('2d'),meter=$('beat').getContext('2d');
ctx.scale(2,2);meter.scale(2,2);
let lastDark=null,woodCache=null,darkWoodCache=null,woodSize='',beatDirty=true;
function isDarkItem(n){return typeof darkItems!=='undefined'&&darkItems.has(n)}
function getWave2Order(){return typeof wave2Order!=='undefined'?wave2Order:Array.from({length:Math.min(18,Math.max(0,items.length-24))},(_,i)=>24+i)}
function getFullOrder(){
 const w2=getWave2Order();
 const extra=Array.from({length:Math.max(0,items.length-42)},(_,i)=>42+i);
 return [...w2,...extra,...Array.from({length:24},(_,i)=>i)]
}
const CLASSIC_KEYS=new Set(['crispy','creamy','fruity','mix']);
const CLASSIC_IDS=Array.from({length:24},(_,i)=>i);
function getBrowseOrder(){
 return index<24?CLASSIC_IDS:Array.from({length:Math.max(0,items.length-24)},(_,i)=>i+24)
}
function seriesList(){
 if(typeof CATALOG_SERIES!=='undefined'&&Array.isArray(CATALOG_SERIES))return CATALOG_SERIES;
 return [
  {key:'all',label:'全部',ids:()=>Array.from({length:items.length},(_,i)=>i)},
  {key:'diy',label:'我的DIY',ids:()=>[]},
  {key:'second',label:'第二弹',ids:()=>getWave2Order()},
  {key:'crispy',label:'脆皮',ids:()=>[0,1,2,3,4,5]},
  {key:'creamy',label:'奶糯',ids:()=>[6,7,8,9,10,11]},
  {key:'fruity',label:'果香',ids:()=>[12,13,14,15,16,17]},
  {key:'mix',label:'混搭',ids:()=>[18,19,20,21,22,23]}
 ]
}
function resolveIds(entry){return entry?(typeof entry.ids==='function'?entry.ids():entry.ids)||[]:[]}
function getItemSeries(id){
 if(typeof getSeriesForItem==='function'){const s=getSeriesForItem(id);if(s)return s}
 const list=seriesList();
 if(id>=24&&id<42)return list.find(s=>s.key==='second')||list[0];
 if(id<24){const k=['crispy','creamy','fruity','mix'][floor(id/6)];return list.find(s=>s.key===k)||list[0]}
 return list[0]
}
function background(force=false){
 let dark=isDarkItem(index);
 let k=min(.85,640/max(1,innerWidth),960/max(1,innerHeight));
 let w=Math.max(1,Math.round(innerWidth*k)),h=Math.max(1,Math.round(innerHeight*k));
 let key=w+'x'+h;
 if(!force&&lastDark===dark&&woodSize===key&&paper.width===w&&paper.height===h)return;
 lastDark=dark;
 if(woodSize!==key){
  woodSize=key;woodCache?.dispose();darkWoodCache?.dispose();
  woodCache=null;darkWoodCache=null
 }
 if(paper.width!==w||paper.height!==h){paper.width=w;paper.height=h}
 let buf=dark?darkWoodCache:woodCache;
 if(!buf){
  buf=makeCanvas();buf.width=w;buf.height=h;
  (dark&&typeof darkWood==='function'?darkWood:wood)({el:buf,c:buf.getContext('2d')});
  if(dark)darkWoodCache=buf;else woodCache=buf
 }
 const pc=paper.getContext('2d');
 pc.save();pc.setTransform(1,0,0,1,0,0);pc.drawImage(buf,0,0);pc.restore();
 let meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=dark?'#141928':'#e5c3a1'
}
let resizeTimer,toastTimer,boardRect,swapAnimation;
window.addEventListener('resize',()=>{boardRect=null;clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>background(true),160)});
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{boardRect=null}).observe(board);
function playing(){return !$('play').hidden&&!document.hidden}
// A 3x display can spend more time compositing two transparent canvases
// than simulating the toy. Composite onto one stage. During a sustained
// slow drag, shrink only the final raster, never the hit grid or physics.
// Ignore idle gaps and the normal cadence of a 30 Hz low-power display.
let stageScale=2,slowFrames=0,slowTime=0;
function fitStage(now,elapsed){
 let scale=stageScale;
 if((!fingers.size&&(!ghosts.length||now-lastAction>140))||now-lastAction>420){
  slowFrames=slowTime=0;
  scale=2
 }else if(fingers.size&&elapsed&&scale>1&&now-lastAction<150){
  if(elapsed>35&&elapsed<175){
   slowTime+=elapsed;
   if(++slowFrames===5){
    scale=stageScale===2&&slowTime<230?1.5:1;
    slowFrames=slowTime=0
   }
  }else slowFrames=slowTime=0
 }
 if(scale===stageScale)return;
 board.width=board.height=scale*S;
 ctx.scale(scale,scale);stageScale=scale
}
function redraw(now,elapsed){
 fitStage(now,elapsed);
 ctx.clearRect(0,0,S,S);
 render(ctx,ctx,now);
 updateBagBtn();
 if(index>=24){
  const last=beatLog[beatLog.length-1];
  const fresh=!!last&&now-last[0]<1100;
  if(fresh||beatDirty){
   meter.clearRect(0,0,206,28);beat(meter,103,14,now);beatDirty=fresh
  }
 }
}
let lastBagUi='';
function updateBagBtn(){
 const bagged=typeof isBagged==='function'?isBagged():(index!==26);
 const highlight=typeof unbaggable!=='undefined'&&unbaggable.has(index)&&bagged;
 const key=bagged+':'+highlight;
 if(lastBagUi===key)return;
 lastBagUi=key;
 const btn=$('bagBtn'),label=btn.querySelector('span');
 if(label)label.textContent=bagged?'拆袋':'套袋';
 btn.classList.toggle('highlight',highlight)
}
function refresh(){
 let extra=index>=24,dark=isDarkItem(index),w2=getWave2Order();
 document.body.classList.toggle('dark',dark);
 $('play').classList.toggle('dark',dark);
 $('play').classList.toggle('extra',extra);
 background();
 const title=items[index][0],h1=$('title');
 h1.textContent=title;
 h1.classList.toggle('long',title.length===6);
 h1.classList.toggle('xlong',title.length>=7);
 const tagText=extra&&typeof wave2Tags!=='undefined'?wave2Tags[index]:'';
 $('tag').textContent=tagText||'';
 $('tag').hidden=!tagText;
 if(index>=42){
  const s=getItemSeries(index),sids=resolveIds(s),pos=sids.indexOf(index)+1;
  $('count').innerHTML='再捏一颗 <i>'+s.label+'</i> <small>'+String(pos||1).padStart(2,'0')+' / '+(sids.length||1)+'</small>'
 }else if(extra){
  const pos=w2.indexOf(index);
  const num=pos>=0?pos+1:index-23;
  $('count').innerHTML='再捏一颗 <i>第二弹</i> <small>'+String(num).padStart(2,'0')+' / '+w2.length+'</small>'
 }else{
  $('count').textContent=String(index+1).padStart(2,'0')+' / 24'
 }
 $('pulse').hidden=!extra;
 beatDirty=true;
 updateBagBtn();
 redraw(Date.now());wake()
}
function showHint(s){$('hint').textContent=s}
function notify(s){
 const toast=$('toast'),host=document.querySelector('dialog[open]')||document.body;
 if(toast.parentNode!==host)host.append(toast);
 toast.textContent=s;toast.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,1900)
}
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',()=>{
 const toast=$('toast');
 if(toast.parentNode===dialog){toast.hidden=true;document.body.append(toast)}
});
let dualMode=false,toppingOpen=false,shakerDown=false;
const mirrored=new Set();
function isShaking(){return toppingOpen&&typeof activeTopping!=='undefined'&&!!activeTopping}
function coords(e){
 const box=boardRect||(boardRect=board.getBoundingClientRect());
 return [(e.clientX-box.left)*S/box.width,(e.clientY-box.top)*S/box.height,e.pressure||.5]
}
board.onpointerdown=e=>{
 swapAnimation?.cancel();
 boardRect=null;
 if(isShaking()){
  if(e.button!==0)return;
  e.preventDefault();
  shakerDown=true;
  try{board.setPointerCapture(e.pointerId)}catch(_){}
  const [x,y]=coords(e);
  if(typeof moveShaker==='function')moveShaker(x,y,true);
  wake();return
 }
 if(e.button!==0&&e.button!==2)return;
 e.preventDefault();
 try{board.setPointerCapture(e.pointerId)}catch(_){}
 const [x,y,p]=coords(e);
 press(e.pointerId,x,y,p);
 if(dualMode||e.shiftKey||e.button===2){
  mirrored.add(e.pointerId);
  press(-e.pointerId-10,S-x,S-y,p)
 }
};
board.onpointermove=e=>{
 if(!isShaking()&&!fingers.has(e.pointerId)&&!mirrored.has(e.pointerId))return;
 const [x,y,p]=coords(e);
 if(isShaking()){
  if(typeof moveShaker==='function')moveShaker(x,y,shakerDown||(e.buttons&1)===1);
  wake();return
 }
 move(e.pointerId,x,y,p);
 if(mirrored.has(e.pointerId))move(-e.pointerId-10,S-x,S-y,p)
};
function endPointer(e,cancel=false){
 if(!isShaking()&&!fingers.has(e.pointerId)&&!mirrored.has(e.pointerId))return;
 const [x,y,p]=coords(e);
 if(isShaking()){
  shakerDown=false;
  if(typeof moveShaker==='function')moveShaker(x,y,false);
  wake();return
 }
 if(!cancel)move(e.pointerId,x,y,p);
 if(fingers.has(e.pointerId))lift(e.pointerId,cancel);
 if(mirrored.has(e.pointerId)){
  const mid=-e.pointerId-10;
  if(!cancel)move(mid,S-x,S-y,p);
  if(fingers.has(mid))lift(mid,cancel);
  mirrored.delete(e.pointerId)
 }
}
board.onpointerup=e=>endPointer(e,false);
board.onpointercancel=board.onlostpointercapture=e=>endPointer(e,true);
board.onpointerleave=e=>{if(isShaking()&&!shakerDown&&!(e.buttons&1)&&typeof moveShaker==='function')moveShaker(coords(e)[0],coords(e)[1],false)};
board.oncontextmenu=e=>e.preventDefault();
board.onkeydown=e=>{if(e.code==='Space'&&!e.repeat&&!isShaking()){e.preventDefault();press(-1,216,216)}};
board.onkeyup=e=>{if(e.code==='Space')lift(-1)};
window.addEventListener('blur',()=>{shakerDown=false;mirrored.clear();if(isShaking()&&typeof moveShaker==='function')moveShaker(320,96,false);cancelAll();wake()});
document.addEventListener('visibilitychange',()=>{shakerDown=false;mirrored.clear();if(isShaking()&&typeof moveShaker==='function')moveShaker(320,96,false);cancelAll();if(playing())wake()});
const toppingList=typeof TOPPING_TYPES!=='undefined'?TOPPING_TYPES:[
 {id:'sesame',name:'黑白芝麻',color:'#2a211b',accent:'#f4e3be'},
 {id:'popboba',name:'爆汁爆珠',color:'#ff7a29',accent:'#ffe29a'},
 {id:'tapioca',name:'黑糖珍珠',color:'#381e12',accent:'#9b5e34'},
 {id:'crumble',name:'脆粉块',color:'#d98b2b',accent:'#fff0bd'},
 {id:'glitter',name:'星闪亮片',color:'#a88bff',accent:'#7ef5ff'},
 {id:'seasalt',name:'海盐碎冰',color:'#8ddff7',accent:'#ffffff'}
];
const toppingBtns=toppingList.map(item=>{
 let b=document.createElement('button');b.type='button';b.className='top-pill';
 let dot=document.createElement('span');dot.className='top-dot';
 dot.style.background='radial-gradient(circle at 35% 30%,'+(item.accent||'#fff')+','+item.color+')';
 b.append(dot,item.name);
 b.onclick=()=>{
  toppingOpen=true;
  if(typeof setActiveTopping==='function')setActiveTopping(item.id);
  syncTopUi();redraw(Date.now());wake();
  notify('移动罐子撒上'+item.name)
 };
 $('toppingChoices').append(b);return [item.id,b]
});
function syncTopUi(){
 $('toppingBar').hidden=!toppingOpen;
 $('play').classList.toggle('topping-open',toppingOpen);
 $('topBtn').setAttribute('aria-pressed',String(toppingOpen));
 const cur=typeof activeTopping!=='undefined'?activeTopping:null;
 for(let [id,b] of toppingBtns){const on=toppingOpen&&cur===id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
}
function closeToppings(silent=false){
 shakerDown=false;
 if(!toppingOpen&&(typeof activeTopping==='undefined'||!activeTopping))return;
 toppingOpen=false;
 if(typeof setActiveTopping==='function')setActiveTopping(null);
 syncTopUi();
 if(!silent){redraw(Date.now());wake()}
}
$('topBtn').onclick=()=>{
 if(toppingOpen){closeToppings();return}
 if(dualMode){dualMode=false;$('dualBtn').setAttribute('aria-pressed','false')}
 mirrCancel();
 toppingOpen=true;
 const first=(typeof activeTopping!=='undefined'&&activeTopping)||toppingList[0].id;
 if(typeof setActiveTopping==='function')setActiveTopping(first);
 syncTopUi();redraw(Date.now());wake();
 notify('按住移动小料罐即可倾倒')
};
$('shakeOnce').onclick=()=>{
 const id=(typeof activeTopping!=='undefined'&&activeTopping)||toppingList[0].id;
 if(typeof sprinkleBurst==='function')sprinkleBurst(id,216,200,16);
 redraw(Date.now());wake()
};
$('clearTop').onclick=()=>{
 if(typeof clearToppings==='function')clearToppings();
 redraw(Date.now());wake();notify('已清空小料')
};
$('finishTop').onclick=()=>{closeToppings();notify('撒好啦，快捏开试试')};
function mirrCancel(){mirrored.clear();cancelAll()}
function choose(n){
 n=((n%items.length)+items.length)%items.length;
 mirrored.clear();boardRect=null;
 closeToppings(true);
 prime();
 write('last',n);
 startGame(n);toySound('touch',.22,{priority:0,original:'down'});buzz(.25);
 swapAnimation?.cancel();
 if(!reduceMotion)swapAnimation=$('board').animate?.([{opacity:.8},{opacity:1}],{duration:105})
}
function nextItem(){
 const order=getBrowseOrder(),pos=order.indexOf(index);
 if(pos<0){choose(order[0]);return}
 choose(order[(pos+1)%order.length])
}
function prevItem(){
 const order=getBrowseOrder(),pos=order.indexOf(index);
 if(pos<0){choose(order[0]);return}
 choose(order[(pos-1+order.length)%order.length])
}
$('next').onclick=nextItem;
$('reset').onclick=()=>choose(index);
function setToolsOpen(open){
 closeToppings(true);
 $('tools').hidden=!open;
 $('moreToggle').hidden=open;
 $('moreToggle').setAttribute('aria-expanded',String(open));
 $('play').classList.toggle('tools-open',open);
 wake()
}
$('moreToggle').onclick=()=>setToolsOpen(true);
$('toolsCollapse').onclick=()=>setToolsOpen(false);
$('bagBtn').onclick=()=>{
 if(typeof toggleBag==='function'){
  const wasBagged=isBagged();
  toggleBag();
  updateBagBtn();
  redraw(Date.now());wake();
  notify(wasBagged?'已拆袋':'已套袋')
 }
};
$('dualBtn').onclick=()=>{
 if(toppingOpen)closeToppings(true);
 dualMode=!dualMode;
 $('dualBtn').setAttribute('aria-pressed',String(dualMode));
 notify(dualMode?'双指模式已开启 · 单指可镜像拉捏':'双指模式已关闭')
};
$('diyBtn').onclick=()=>settings();
$('makeBtn').onclick=()=>openStudio();
// Short taps still toggle immediately. Holding either control opens
// settings without changing the current sound or vibration preference.
function bindFeedbackButton(id,toggle){
 const button=$(id);
 let timer,held=false;
 const cancel=()=>clearTimeout(timer);
 button.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  cancel();
  held=false;
  timer=setTimeout(()=>{
   held=true;
   settings();
   $(id==='soundToggle'?'toneControl':'strengths').scrollIntoView({block:'nearest'})
  },480)
 };
 button.onpointerup=button.onpointercancel=button.onpointerleave=cancel;
 window.addEventListener('blur',cancel);
 button.oncontextmenu=e=>e.preventDefault();
 button.onclick=e=>{
  if(held&&e.detail){held=false;return}
  toggle()
 }
}
function showLevel(){
 $('buzz').setAttribute('aria-pressed',String(!!level));
 [...$('strengths').children].forEach((b,i)=>{b.classList.toggle('active',level===i);b.setAttribute('aria-pressed',String(level===i))})
}
function setLevel(i){
 level=i;failed=false;write('level',level);stopFeedback();showLevel();
 $('support').textContent=getHapticStatusText();
 if(level)buzz(.68);
 wake()
}
bindFeedbackButton('buzz',()=>{
 setLevel(level?0:2);
 notify(level?(typeof getHapticStatusText==='function'?getHapticStatusText():'通用体感震动已开启'):'震动已关闭 · 长按调整手感')
});

/* Shared Options */
const fillOptions=[
 ['原味','','conic-gradient(#f5e6c8,#e8c59e,#f7efe0,#d7b28c,#f5e6c8)'],
 ['蛋黄','f4a21d','#f4a21d'],
 ['草莓','f47b96','#f47b96'],
 ['芋泥','a984d9','#a984d9'],
 ['抹茶','6dc79a','#6dc79a'],
 ['焦糖','d8853a','#d8853a'],
 ['星空','6ee7f7','linear-gradient(135deg,#2a2159,#6d55b8,#6ee7f7)']
];
const shellColorPresets=[
 ['草莓粉','f49bb2','#f49bb2'],
 ['奶白','f5ede0','#f5ede0'],
 ['薄荷青','8dd7c7','#8dd7c7'],
 ['焦糖金','d99546','#d99546'],
 ['香芋紫','b89be6','#b89be6'],
 ['暗夜黑','3d3740','#3d3740']
];
const fill2Presets=[
 ['无','','conic-gradient(#e7e1d6,#d1c7b8,#f3eee5,#d1c7b8)'],
 ['草莓','f47b96','#f47b96'],
 ['蛋黄','f4a21d','#f4a21d'],
 ['抹茶','6dc79a','#6dc79a'],
 ['芋泥','a984d9','#a984d9'],
 ['星空','6ee7f7','linear-gradient(135deg,#2a2159,#6d55b8,#6ee7f7)']
];
const viscosityOptions=[['稀流心',0],['丝滑稠',1],['厚拉丝',2]];
const threadOptions=[
 ['无','none','transparent'],
 ['红白','red-white','repeating-linear-gradient(135deg,#b83a28 0 4px,#fff7e8 4px 8px)'],
 ['麻绳','caramel','linear-gradient(90deg,#a46a35,#d8a878,#a46a35)'],
 ['粉线','pink','linear-gradient(90deg,#e88ca5,#ffd4df,#e88ca5)'],
 ['薄荷','mint','linear-gradient(90deg,#4fb39b,#c4f2e6,#4fb39b)'],
 ['金线','gold','linear-gradient(90deg,#c9972c,#ffe99f,#c9972c)']
];
const bubbleOptions=[['关',0],['微泡',1],['爆气',2]];

/* Clean 调馅 & 手感 Dialog (NO shell DIY / NO image upload) */
const fillBtns=fillOptions.map(([name,hex,swatch])=>{
 let b=document.createElement('button');b.type='button';b.className='swatch-btn';
 let dot=document.createElement('span');dot.className='swatch-dot';dot.style.background=swatch;
 b.append(dot,name);
 b.onclick=()=>{applyDiy({fillHex:hex});write('fillHex',hex);showDiy();notify('已换馅 · '+name)};
 $('fills').append(b);return [hex,b]
});
const viscosityBtns=viscosityOptions.map(([name,val])=>{
 let b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{applyDiy({viscosity:val});write('viscosity',val);showDiy();notify('史莱姆稠度 · '+name)};
 $('viscosity').append(b);return [val,b]
});
const threadBtns=threadOptions.map(([name,val,bg])=>{
 let b=document.createElement('button');b.type='button';b.className='chip-btn';
 if(val!=='none'){let line=document.createElement('span');line.className='chip-line';line.style.background=bg;b.append(line)}
 b.append(name);
 b.onclick=()=>{applyDiy({thread:val});write('thread',val);showDiy();notify('封口线 · '+name)};
 $('threads').append(b);return [val,b]
});
const bubbleBtns=bubbleOptions.map(([name,val])=>{
 let b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{applyDiy({bubbles:val});write('bubbles',val);showDiy()};
 $('bubbles').append(b);return [val,b]
});
$('swirlBtn').onclick=()=>{
 const raw=(typeof diyState!=='undefined'&&diyState.fillHex)||$('innerColor').value||'';
 const hex=raw.replace(/^#/,'');
 if(typeof dropColorSwirl==='function')dropColorSwirl(hex);
 redraw(Date.now());wake();
 notify('已挤入一勺新颜色，去揉匀混色吧！')
};
$('innerReset').onclick=()=>{
 applyDiy({fillHex:''});
 write('fillHex','');showDiy();notify('已恢复原馅')
};
$('innerColor').oninput=e=>{
 const hex=e.target.value.replace(/^#/,'').toLowerCase();
 applyDiy({fillHex:hex});write('fillHex',hex);showDiy()
};
function applyDiy(patch){
 if(typeof setDiy==='function'){setDiy(patch);redraw(Date.now());wake()}
}
function isHex6(s){return typeof s==='string'&&/^[0-9a-fA-F]{6}$/.test(s)}
function showDiy(){
 const st=typeof diyState!=='undefined'?diyState:{fillHex:'',viscosity:1,thread:'none',bubbles:0};
 const fHex=(st.fillHex||'').toLowerCase(),vis=st.viscosity===0||st.viscosity===2?st.viscosity:1;
 for(let [hex,b] of fillBtns){const on=fHex===hex;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [val,b] of viscosityBtns){const on=vis===val;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [val,b] of threadBtns){const on=(st.thread||'none')===val;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [val,b] of bubbleBtns){const on=(st.bubbles||0)===val;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 if(isHex6(fHex))$('innerColor').value='#'+fHex
}
function restoreDiy(){
 const fillHex=read('fillHex'),visRaw=read('viscosity'),thread=read('thread'),bubblesRaw=read('bubbles');
 const patch={viscosity:1};
 if(fillHex!==undefined&&fillHex!==null&&(fillHex===''||isHex6(fillHex)))patch.fillHex=fillHex.toLowerCase();
 if(visRaw!==undefined&&visRaw!==null&&visRaw!==''){const v=Number(visRaw);if([0,1,2].includes(v))patch.viscosity=v}
 if(thread!==undefined&&thread!==null&&threadOptions.some(o=>o[1]===thread))patch.thread=thread;
 if(bubblesRaw!==undefined&&bubblesRaw!==null&&bubblesRaw!==''){const b=Number(bubblesRaw);if([0,1,2].includes(b))patch.bubbles=b}
 if(typeof diyState!=='undefined')Object.assign(diyState,patch);
 showDiy()
}
function settings(){
 showLevel();showSound();showDiy();
 $('support').textContent=typeof getHapticStatusText==='function'?getHapticStatusText():'通用体感震动已开启（低频脉冲 + 画面微震）。';
 $('settings').showModal();
 $('settingsBody').scrollTop=0;
 try{$('settings').focus({preventScroll:true})}catch(_){$('settings').focus()}
}
const volumeButtons=soundChoices.map((name,i)=>{
 let b=document.createElement('button');b.type='button';b.textContent=name;
 b.onclick=()=>{setSound(i);showSound()};$('soundBtns').append(b);return b
});
// The shelf and settings share the same saved tone. Retune the current
// preview without changing the progress, volume or audio session.
const toneButtons=[];
for(const group of [$('toneBtns'),$('shelfTones')]){
 for(const [key,profile] of Object.entries(tones)){
  const button=document.createElement('button');
  button.type='button';button.textContent=profile.label;
  button.dataset.tone=key;
  button.onclick=()=>{
   soundTone=key;write('tone',key);
   showSound();
   if(!soundOn)return;
   if(listening){
    if(heard>=0)hearToy(heard,heardTile,heardVariant)
   }else{
    playback.stop(.008);
    prime();
    toySound('open',.84,{channel:'preview',priority:3,variant:0})
   }
  };
  group.append(button);
  toneButtons.push(button)
 }
}
function showSound(){
 const btn=$('soundToggle');
 btn.setAttribute('aria-pressed',String(soundOn));
 const label=soundOn?(soundLevel===2?'音效':soundChoices[soundLevel]):'静音';
 btn.querySelector('span').textContent=label;
 btn.title=(soundOn?'轻点静音':'轻点开启音效')+'，长按调音量和音色';
 btn.setAttribute('aria-label',label==='音效'?label:'音效 · '+label);
 btn.setAttribute('aria-description','长按调音量和音色');
 for(const button of toneButtons){
  const active=button.dataset.tone===soundTone;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active))
 }
 volumeButtons.forEach((button,i)=>{
  button.classList.toggle('active',i===soundLevel);
  button.setAttribute('aria-pressed',String(i===soundLevel))
 })
}
bindFeedbackButton('soundToggle',()=>{
 setSound(soundOn?0:savedSoundLevel());
 showSound()
});
$('done').onclick=()=>$('settings').close();
for(let [i,name] of ['关','轻柔','标准','强烈'].entries()){
 let b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>setLevel(i);$('strengths').append(b)
}

/* Standalone DIY 自己的史莱姆 Studio */
let savedCustom=[];
const studioState={
 name:'',shapeKey:'round',shellHex:'f49bb2',shellStyle:'sugar',
 fillHex:'ffe08a',fillHex2:'f47b96',viscosity:1,
 bagged:false,thread:'none',bubbles:0,sparkles:true,dark:false,
 shellImg:null,innerImg:null
};
const studioShapeOpts=[['圆卵','round'],['方砖','brick'],['甜甜圈','donut'],['爱心','heart'],['小熊','bear'],['水晶','crystal']];
const studioStyleOpts=[['薄糖壳','sugar'],['酥脆饼','cookie'],['厚蜡壳','wax']];
const studioFillPresets=fillOptions.filter(o=>o[1]!=='');
const studioShapeBtns=studioShapeOpts.map(([label,key])=>{
 let b=document.createElement('button');b.type='button';b.className='chip-btn';b.textContent=label;
 b.onclick=()=>{studioState.shapeKey=key;syncStudioUi()};
 $('studioShapes').append(b);return [key,b]
});
const studioStyleBtns=studioStyleOpts.map(([label,key])=>{
 let b=document.createElement('button');b.type='button';b.textContent=label;
 b.onclick=()=>{studioState.shellStyle=key;syncStudioUi()};
 $('studioShellStyles').append(b);return [key,b]
});
const studioShellBtns=shellColorPresets.map(([label,hex,swatch])=>{
 let b=document.createElement('button');b.type='button';b.className='swatch-btn';
 let dot=document.createElement('span');dot.className='swatch-dot';dot.style.background=swatch;
 b.append(dot,label);
 b.onclick=()=>{studioState.shellHex=hex;syncStudioUi()};
 $('studioShellSwatches').append(b);return [hex,b]
});
const studioFillBtns=studioFillPresets.map(([label,hex,swatch])=>{
 let b=document.createElement('button');b.type='button';b.className='swatch-btn';
 let dot=document.createElement('span');dot.className='swatch-dot';dot.style.background=swatch;
 b.append(dot,label);
 b.onclick=()=>{studioState.fillHex=hex;syncStudioUi()};
 $('studioFillSwatches').append(b);return [hex,b]
});
const studioFill2Btns=fill2Presets.map(([label,hex,swatch])=>{
 let b=document.createElement('button');b.type='button';b.className='swatch-btn';
 let dot=document.createElement('span');dot.className='swatch-dot';dot.style.background=swatch;
 b.append(dot,label);
 b.onclick=()=>{studioState.fillHex2=hex;syncStudioUi()};
 $('studioFill2Swatches').append(b);return [hex,b]
});
const studioVisBtns=viscosityOptions.map(([label,val])=>{
 let b=document.createElement('button');b.type='button';b.textContent=label;
 b.onclick=()=>{studioState.viscosity=val;syncStudioUi()};
 $('studioViscosity').append(b);return [val,b]
});
const studioThreadBtns=threadOptions.map(([label,val,bg])=>{
 let b=document.createElement('button');b.type='button';b.className='chip-btn';
 if(val!=='none'){let line=document.createElement('span');line.className='chip-line';line.style.background=bg;b.append(line)}
 b.append(label);
 b.onclick=()=>{studioState.thread=val;syncStudioUi()};
 $('studioThreads').append(b);return [val,b]
});
const studioBubbleBtns=bubbleOptions.map(([label,val])=>{
 let b=document.createElement('button');b.type='button';b.textContent=label;
 b.onclick=()=>{studioState.bubbles=val;syncStudioUi()};
 $('studioBubbles').append(b);return [val,b]
});
function drawStudioPreview(){
 const cv=$('diyPreview');
 $('studioPreviewWrap').classList.toggle('is-dark',studioState.dark);
 if(typeof renderCustomPreview==='function'){
  try{renderCustomPreview(cv,studioState);return}catch(_){}
 }
 const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);
 c.fillStyle='#'+(studioState.shellHex||'f49bb2');
 c.beginPath();c.arc(cv.width/2,cv.height/2,cv.width*.34,0,TAU);c.fill()
}
function syncStudioUi(){
 $('diyName').value=studioState.name;
 for(let [k,b] of studioShapeBtns){const on=studioState.shapeKey===k;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [k,b] of studioStyleBtns){const on=studioState.shellStyle===k;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [h,b] of studioShellBtns){const on=studioState.shellHex.toLowerCase()===h;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [h,b] of studioFillBtns){const on=studioState.fillHex.toLowerCase()===h;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [h,b] of studioFill2Btns){const on=(studioState.fillHex2||'').toLowerCase()===h;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [v,b] of studioVisBtns){const on=studioState.viscosity===v;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [v,b] of studioThreadBtns){const on=studioState.thread===v;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 for(let [v,b] of studioBubbleBtns){const on=studioState.bubbles===v;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 if(isHex6(studioState.shellHex))$('studioShellColor').value='#'+studioState.shellHex;
 if(isHex6(studioState.fillHex))$('studioFillColor').value='#'+studioState.fillHex;
 if(isHex6(studioState.fillHex2))$('studioFill2Color').value='#'+studioState.fillHex2;
 $('studioBagToggle').setAttribute('aria-pressed',String(studioState.bagged));
 $('studioBagToggle').classList.toggle('active',studioState.bagged);
 $('studioDarkToggle').setAttribute('aria-pressed',String(studioState.dark));
 $('studioDarkToggle').classList.toggle('active',studioState.dark);
 $('studioSparkToggle').setAttribute('aria-pressed',String(studioState.sparkles));
 $('studioSparkToggle').classList.toggle('active',studioState.sparkles);
 if(!studioState.shellImg)$('studioShellPrev').hidden=true;
 if(!studioState.innerImg)$('studioInnerPrev').hidden=true;
 drawStudioPreview()
}
function openStudio(){
 closeToppings(true);mirrCancel();
 syncStudioUi();
 $('diyStudio').showModal();
 $('studioBody').scrollTop=0;
 try{$('diyStudio').focus({preventScroll:true})}catch(_){$('diyStudio').focus()}
}
function closeStudio(){if($('diyStudio').open)$('diyStudio').close()}
$('studioClose').onclick=$('studioCancel').onclick=closeStudio;
$('diyName').oninput=e=>{studioState.name=e.target.value};
$('studioShellColor').oninput=e=>{studioState.shellHex=e.target.value.replace(/^#/,'').toLowerCase();syncStudioUi()};
$('studioFillColor').oninput=e=>{studioState.fillHex=e.target.value.replace(/^#/,'').toLowerCase();syncStudioUi()};
$('studioFill2Color').oninput=e=>{studioState.fillHex2=e.target.value.replace(/^#/,'').toLowerCase();syncStudioUi()};
$('studioBagToggle').onclick=()=>{studioState.bagged=!studioState.bagged;syncStudioUi()};
$('studioDarkToggle').onclick=()=>{studioState.dark=!studioState.dark;syncStudioUi()};
$('studioSparkToggle').onclick=()=>{studioState.sparkles=!studioState.sparkles;syncStudioUi()};
$('studioShellPick').onclick=()=>$('studioShellFile').click();
$('studioShellFile').onchange=e=>{
 const file=e.target.files&&e.target.files[0];e.target.value='';
 if(!file||typeof loadImageToCanvas!=='function')return;
 loadImageToCanvas(file,S*2,(cv,url)=>{
  if(!cv){notify('图片读取失败');return}
  studioState.shellImg=cv;
  $('studioShellPrev').src=url||'';$('studioShellPrev').hidden=!url;
  drawStudioPreview();notify('已导入脆皮图片')
 })
};
$('studioShellClear').onclick=()=>{
 studioState.shellImg=null;
 $('studioShellPrev').removeAttribute('src');$('studioShellPrev').hidden=true;
 drawStudioPreview()
};
$('studioInnerPick').onclick=()=>$('studioInnerFile').click();
$('studioInnerFile').onchange=e=>{
 const file=e.target.files&&e.target.files[0];e.target.value='';
 if(!file||typeof loadImageToCanvas!=='function')return;
 loadImageToCanvas(file,S,(cv,url)=>{
  if(!cv){notify('图片读取失败');return}
  studioState.innerImg=cv;
  $('studioInnerPrev').src=url||'';$('studioInnerPrev').hidden=!url;
  drawStudioPreview();notify('已导入内芯图片')
 })
};
$('studioInnerClear').onclick=()=>{
 studioState.innerImg=null;
 $('studioInnerPrev').removeAttribute('src');$('studioInnerPrev').hidden=true;
 drawStudioPreview()
};
function persistCustomSlimes(){
 try{write('customSlimes',JSON.stringify(savedCustom))}catch(_){}
}
function restoreCustomSlimes(){
 const raw=read('customSlimes');
 if(!raw)return;
 try{
  const parsed=JSON.parse(raw);
  if(!Array.isArray(parsed))return;
  savedCustom=[];
  let migrated=false;
  for(let entry of parsed){
   if(!entry||typeof entry!=='object')continue;
   if(typeof registerCustomSlime==='function'){
    const id=registerCustomSlime(entry);
    if(id!==entry.id)migrated=true;
    savedCustom.push({...entry,id})
   }
  }
  if(migrated)persistCustomSlimes()
 }catch(_){}
}
$('studioSave').onclick=()=>{
 if(typeof registerCustomSlime!=='function'){notify('DIY模块尚未就绪');return}
 const label=(studioState.name||'').trim()||('我的脆皮'+(savedCustom.length+1));
 const cfg={
  name:label,
  shapeKey:studioState.shapeKey,
  shellHex:studioState.shellHex||'f49bb2',
  shellStyle:studioState.shellStyle,
  fillHex:studioState.fillHex||'ffe08a',
  fillHex2:studioState.fillHex2||'',
  viscosity:studioState.viscosity,
  bagged:studioState.bagged,
  thread:studioState.thread,
  bubbles:studioState.bubbles,
  sparkles:studioState.sparkles,
  dark:studioState.dark
 };
 const newId=registerCustomSlime(cfg);
 if(typeof loadCustomSlimeMedia==='function')loadCustomSlimeMedia(newId,studioState.shellImg,studioState.innerImg);
 savedCustom.push({...cfg,id:newId});
 persistCustomSlimes();
 thumbUrls.delete(newId);
 closeStudio();
 if(typeof diyState!=='undefined'){
  diyState.fillHex='';
  diyState.shellHex='';
  diyState.thread=cfg.thread;
  diyState.bubbles=cfg.bubbles;
  diyState.viscosity=cfg.viscosity
 }
 write('fillHex','');write('thread',cfg.thread);write('bubbles',cfg.bubbles);write('viscosity',cfg.viscosity);
 showDiy();
 buildNav();
 $('shelfSearch').placeholder='搜'+items.length+'款名称或材质';
 choose(newId);
 notify('已保存「'+label+'」，开捏吧！')
};

/* Scalable Catalog with Search, Random Picker, 我的DIY, and Lazy WebP Thumbnails */
const thumbUrls=new Map();
let activeSeriesKey='all',shelfToken=0,thumbTimer=0,thumbObs=null,thumbQueue=[],navBtns=[];
function getThumbUrl(id){
 if(thumbUrls.has(id))return thumbUrls.get(id);
 const cv=thumbnail(id);
 let url='';
 try{
  url=cv.toDataURL('image/webp',.82);
  if(!url||!url.startsWith('data:image/webp'))url=cv.toDataURL('image/png')
 }catch(_){
  try{url=cv.toDataURL('image/png')}catch(_2){url=''}
 }
 if(cv.width)cv.width=cv.height=0;
 if(url)thumbUrls.set(id,url);
 return url
}
function stopThumbBatch(){
 shelfToken++;
 thumbQueue=[];
 if(thumbTimer){cancelAnimationFrame(thumbTimer);thumbTimer=0}
 if(thumbObs){thumbObs.disconnect();thumbObs=null}
}
function queueThumb(id,slot,token){
 if(token!==shelfToken)return;
 thumbQueue.push([id,slot]);
 if(!thumbTimer)thumbTimer=requestAnimationFrame(()=>pumpThumbs(token))
}
function pumpThumbs(token){
 thumbTimer=0;
 if(token!==shelfToken)return;
 const t0=typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
 let count=0;
 while(thumbQueue.length&&count<3){
  let [id,slot]=thumbQueue.shift();
  if(slot.dataset.loaded)continue;
  slot.dataset.loaded='1';
  const url=getThumbUrl(id);
  if(url){
   let img=document.createElement('img');
   img.className='thumb-img';img.alt='';img.decoding='async';img.src=url;
   slot.replaceChildren(img)
  }
  count++;
  const nowT=typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
  if(nowT-t0>=8)break
 }
 if(thumbQueue.length)thumbTimer=requestAnimationFrame(()=>pumpThumbs(token))
}
function buildNav(){
 const nav=$('seriesNav');nav.replaceChildren();
 navBtns=seriesList().map(entry=>{
  let b=document.createElement('button');b.type='button';
  let cnt=document.createElement('span');cnt.className='nav-cnt';cnt.textContent=resolveIds(entry).length;
  b.append(entry.label);
  if(!CLASSIC_KEYS.has(entry.key))b.append(cnt);
  b.setAttribute('aria-label',entry.label+(CLASSIC_KEYS.has(entry.key)?'':(' '+cnt.textContent+' 款')));
  b.onclick=()=>{
   activeSeriesKey=entry.key;
   if($('shelfSearch').value)$('shelfSearch').value='';
   renderShelf(true)
  };
  nav.append(b);return [entry.key,b]
 })
}
// Audition uses the same two gestures as gameplay. Changing the filter or
// leaving the shelf cancels the second gesture as well as the current voice.
let listening=false, heard=-1, heardTile=null, heardVariant=0, auditionTimer=0;
function stopAudition(){
 clearTimeout(auditionTimer);
 auditionTimer=0;
 if(heard>=0)playback.stop(.008,'preview')
}
function auditionControls(){
 const enable=listening&&!soundOn;
 $('playHeard').hidden=!listening||(!enable&&heard<0);
 $('playHeard').textContent=enable?'开启音效':'捏这款';
 $('score').hidden=!$('playHeard').hidden;
}
function clearAudition(){
 stopAudition();
 heardTile?.classList.remove('heard');
 heardTile?.removeAttribute('aria-current');
 heardTile=null;heard=-1;
 auditionControls()
}
function toggleAudition(value){
 listening=value;
 clearAudition();
 $('shelf').classList.toggle('listening',value);
 $('audition').setAttribute('aria-pressed',String(value));
 $('audition').querySelector('span').textContent=value?'退出':'试听';
 $('shelfSearch').placeholder=value?'搜名称或声音':'搜'+items.length+'款名称或材质';
 $('randomBtn').textContent=value?'随机听':'随机一款';
 $('shelfTitle').textContent=value?'点图试听':'捏捏图鉴'
}
function hearToy(i,tile,variant=i===heard?heardVariant+1:0){
 clearAudition();
 heard=i;heardTile=tile;heardVariant=variant;
 tile.classList.add('heard');tile.setAttribute('aria-current','true');
 auditionControls();
 if(!soundOn){notify('点右上角开启音效');return}
 prime();
 const duration=toySound('open',1,{channel:'preview',priority:3,variant},i);
 auditionTimer=setTimeout(()=>{
  auditionTimer=0;
  if(listening&&heard===i&&!document.hidden){
   toySound('rub',.73,{channel:'preview',priority:1,variant},i)
  }
 },duration+75)
}
$('audition').onclick=()=>toggleAudition(!listening);
$('playHeard').onclick=()=>{
 if(!soundOn){
  setSound(savedSoundLevel(),false);showSound();auditionControls();
  if(heard>=0)hearToy(heard,heardTile,heardVariant);
  return
 }
 if(heard>=0){const id=heard;closeShelf();choose(id)}
};
window.addEventListener('blur',stopAudition);
window.addEventListener('pagehide',stopAudition);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudition()});
function matchItem(id,q){
 const it=items[id];if(!it)return false;
 const tag=(typeof wave2Tags!=='undefined'&&wave2Tags[id])||'';
 const s=getItemSeries(id);
 const hay=(soundFor(id).caption+' '+it[0]+' '+it[1]+' '+it[2]+' '+it[3]+' '+tag+' '+(s?s.label:'')).toLowerCase();
 return hay.includes(q)
}
function shelf(keyOrIndex){
 if(typeof keyOrIndex==='string')activeSeriesKey=keyOrIndex;
 else if(typeof keyOrIndex==='number'){
  const list=seriesList();
  activeSeriesKey=list[keyOrIndex]?list[keyOrIndex].key:'all'
 }
 renderShelf(true)
}
function renderShelf(scrollNav=false){
 if(listening)clearAudition();
 stopThumbBatch();
 const token=shelfToken;
 const list=$('cards'),q=$('shelfSearch').value.trim().toLowerCase();
 const totalTried=[...tried].filter(i=>i>=0&&i<items.length).length;
 const classicTried=[...tried].filter(i=>i>=0&&i<24).length;
 const allSeries=seriesList();
 let ids,entry=null,activeBtn=null,classicView=false;
 if(q){
  ids=[];
  for(let i=0;i<items.length;i++)if(matchItem(i,q))ids.push(i);
  $('score').textContent='命中 '+ids.length+' · '+totalTried+' / '+items.length
 }else{
  entry=allSeries.find(s=>s.key===activeSeriesKey)||allSeries[0];
  activeSeriesKey=entry.key;
  ids=resolveIds(entry);
  classicView=CLASSIC_KEYS.has(entry.key);
  if(entry.key==='all')$('score').textContent=totalTried+' / '+items.length;
  else if(classicView)$('score').textContent=classicTried+' / 24';
  else{
   const done=ids.filter(i=>tried.has(i)).length;
   $('score').textContent=done+' / '+ids.length+' · 总 '+totalTried+' / '+items.length
  }
 }
 $('shelf').classList.toggle('classic',classicView);
 $('shelfTools').hidden=classicView;
 for(let [key,b] of navBtns){
  const on=!q&&key===activeSeriesKey;
  b.classList.toggle('active',on);
  b.setAttribute('aria-pressed',String(on));
  if(on)activeBtn=b
 }
 if(scrollNav&&activeBtn&&activeBtn.scrollIntoView){
  try{activeBtn.scrollIntoView({inline:'center',block:'nearest'})}catch(_){}
 }
 list.replaceChildren();list.scrollTop=0;
 if(!q&&entry&&entry.key==='diy'&&!ids.length){
  let box=document.createElement('div');box.className='diy-empty';
  let p=document.createElement('p');p.textContent='还没有亲手制作的史莱姆，快来调一颗专属脆皮吧！';
  let cta=document.createElement('button');cta.id='emptyDiyBtn';cta.type='button';cta.textContent='+ DIY 第一颗史莱姆';
  cta.onclick=()=>{closeShelf();openStudio()};
  box.append(p,cta);list.append(box);return
 }
 if(!ids.length){
  let msg=document.createElement('div');msg.className='empty-msg';
  msg.textContent='没有找到「'+q+'」相关的捏捏，换个词试试';
  list.append(msg);return
 }
 const useObs=typeof IntersectionObserver!=='undefined';
 if(useObs){
  thumbObs=new IntersectionObserver(entries=>{
   if(token!==shelfToken)return;
   for(let en of entries){
    if(en.isIntersecting){
     const slot=en.target;
     thumbObs.unobserve(slot);
     queueThumb(Number(slot.dataset.id),slot,token)
    }
   }
  },{root:list,rootMargin:'220px'})
 }
 const frag=document.createDocumentFragment();
 for(let i of ids){
  let b=document.createElement('button');
  b.type='button';
  b.className='tile'+(tried.has(i)?' tried':'')+(i===index?' selected':'')+(isDarkItem(i)?' dark-tile':'');
  if(i>=24&&typeof wave2Tags!=='undefined'&&wave2Tags[i]){
   let badge=document.createElement('span');badge.className='badge';badge.textContent=wave2Tags[i];b.append(badge)
  }
  let slot=document.createElement('div');slot.className='thumb-slot';slot.dataset.id=String(i);
  if(thumbUrls.has(i)){
   slot.dataset.loaded='1';
   let img=document.createElement('img');
   img.className='thumb-img';img.alt='';img.decoding='async';img.src=thumbUrls.get(i);
   slot.append(img)
  }else if(useObs){
   thumbObs.observe(slot)
  }else{
   queueThumb(i,slot,token)
  }
  let label=document.createElement('span');label.className='tile-name';label.textContent=items[i][0];
  let tone=document.createElement('span');tone.className='tile-sound';tone.textContent=soundFor(i).caption;
  b.append(slot,label,tone);
  b.onclick=()=>{if(listening){hearToy(i,b);return}closeShelf();choose(i)};
  frag.append(b)
 }
 list.append(frag)
}
function closeShelf(){toggleAudition(false);stopThumbBatch();$('play').hidden=false;$('shelf').hidden=true;tilt.sync();wake()}
$('shelfSearch').oninput=()=>renderShelf(false);
$('randomBtn').onclick=()=>{
 if(listening){
  const choices=[...$('cards').querySelectorAll('.tile')];
  if(!choices.length)return;
  if(choices.length>1&&heardTile)choices.splice(choices.indexOf(heardTile),1);
  const tile=choices[floor(Math.random()*choices.length)];
  tile.scrollIntoView({block:'nearest'});tile.click();
  return
 }
 const untried=[];
 for(let i=0;i<items.length;i++)if(!tried.has(i)&&i!==index)untried.push(i);
 const pool=untried.length?untried:Array.from({length:items.length},(_,i)=>i).filter(i=>i!==index);
 if(!pool.length)return;
 const target=pool[floor(Math.random()*pool.length)];
 closeShelf();choose(target);notify('随机选中 · '+items[target][0])
};
$('back').onclick=closeShelf;
function openShelf(audition=false){
 closeToppings(true);mirrCancel();
 if(!$('tools').hidden)setToolsOpen(false);
 $('play').hidden=true;$('shelf').hidden=false;
 tilt.sync();
 $('shelfSearch').placeholder='搜'+items.length+'款名称或材质';
 $('shelfSearch').value='';
 buildNav();
 toggleAudition(audition);
 shelf(audition?'all':getItemSeries(index).key)
}
$('album').onclick=()=>openShelf();
document.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){
  if($('diyStudio').open){closeStudio();return}
  if($('settings').open){$('settings').close();return}
  if(!$('shelf').hidden){
   if($('shelfSearch').value){$('shelfSearch').value='';renderShelf(false);return}
   closeShelf();return
  }
  if(toppingOpen){closeToppings();return}
  if(!$('tools').hidden){setToolsOpen(false);return}
 }
 if(!$('shelf').hidden||$('settings').open||$('diyStudio').open)return;
 if(e.code==='ArrowRight'){e.preventDefault();nextItem()}
 else if(e.code==='ArrowLeft'){e.preventDefault();prevItem()}
 else if(e.code==='KeyR'&&!e.repeat){e.preventDefault();choose(index)}
};
restoreCustomSlimes();
buildNav();
$('shelfSearch').placeholder='搜'+items.length+'款名称或材质';
const savedLast=read('last');
const parsedLast=savedLast!==undefined&&savedLast!==null&&savedLast!==''?Number(savedLast):NaN;
const initialIndex=Number.isInteger(parsedLast)&&parsedLast>=0&&parsedLast<items.length?parsedLast:0;
showLevel();showSound();restoreDiy();syncTopUi();startGame(initialIndex);background();
// Deep links from the sound guide prefilter the shelf only. No autoplay,
// progress change or write to the last-used toy before a deliberate tap.
const entryParams=new URLSearchParams(location.search);
if(entryParams.get('listen')==='1'){
 openShelf(true);
 const id=Number(entryParams.get('toy'))-1;
 if(Number.isInteger(id)&&id>=0&&id<BUILTIN_COUNT){
  $('shelfSearch').value=items[id][0];
  renderShelf()
 }
}

/* Native-shell hooks: Android WebView routes the system Back gesture here first. */
window.__nienieBack=function(){
 if($('diyStudio').open){closeStudio();return true}
 if($('settings').open){$('settings').close();return true}
 if(!$('shelf').hidden){
  if($('shelfSearch').value){$('shelfSearch').value='';renderShelf(false);return true}
  closeShelf();return true
 }
 if(toppingOpen){closeToppings();return true}
 if(!$('tools').hidden){setToolsOpen(false);return true}
 return false
};
window.__nieniePause=function(){playback.pause();tilt.pause();mirrCancel();closeToppings(true)};
window.__nienieResume=function(){tilt.sync();playback.foreground();wake()};
