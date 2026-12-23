let D=2,index=0,scene,parts=[],fingers=new Map(),ghosts=[],broken=0,started=0,lastRub=0,shake=0,lastFrame=0;
let hint='',tried=new Set((read('tried')||'').split(',').filter(Boolean).map(Number));
let stretchStep=0,pairDistance=0,lastStretch=0;
let dxBag=0,dyBag=0,angle=0,lastAction=0;
let diyState={fillHex:'',shellHex:'',shellImg:null,innerImg:null,viscosity:1,thread:'none',bubbles:0};
let baseInside=null,stuckShards=[],slimeSpecks=[],lastFuseInject=0;
const isMini=typeof mini!=='undefined'&&mini;
const reduceMotion=!isMini&&typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const B=isMini?N:S;
const MAX_SPECKS=isMini?110:240,MAX_SHARDS=isMini?44:76,MAX_SHARDS_SPLIT=isMini?52:84,MAX_PARTS=isMini?80:158,MAX_PARTS_CUSTOM=isMini?96:175;
let baseLayer=null,baseCtx=null,base432=null,base32=null,out32=null,bubbleSprite=null,ambientTimer=0;
const dirtyBlock=gridBuffer('dirtyBlock',Uint8Array,NN);
const customMedia=new Map();
let bagOpen=false,bagTearAnim=0,bagTearStart=0,tornFilm=null;
let bubbles=[],sparkles=[],jellyRipples=[],cameraFlash=0,cameraFlashed=false,cameraFlashPos={x:216,y:216};
let marble=null,lastClink=0,lastBubbleSpawn=0;
function isBagged(){return !bagOpen}
function getMeta(i){return (typeof extraMeta!=='undefined'&&extraMeta[i])||null}
function hasMarble(i){let m=getMeta(i);return !!(recipes[i]&&recipes[i].mode==='ramune')||!!(m&&m.marble)}
function hasSparkle(i){let m=getMeta(i);return !!(m&&m.sparkles)}
function hexToRgb(hex){
 let clean=String(hex||'').replace('#','').trim();
 if(!/^[0-9a-fA-F]{6}$/.test(clean))return [244,162,29];
 return clean.match(/../g).map(x=>parseInt(x,16))
}
function playClinkSafe(now,vol=.35){
 if(now-lastClink<110)return;
 lastClink=now;
 toySound('collision',vol,{priority:0,original:'down'})
}
function makeArt(id,detail){
 let prev=D;D=detail;seed=id*1351+89;
 let back=layer(D),film=layer(D),food=layer(D,S,S,detail>=1);
 let bagged=(typeof noPouch!=='undefined')?(id===index&&detail>=1?!bagOpen:!noPouch.has(id)):(id!==26);
 if(bagged){
  pouch(back,film);
  if(typeof drawSealThread==='function')drawSealThread(film.c,id===index&&detail>=1?diyState.thread:'none')
 }
 let savedZones=zones;zones=D>=1?[]:null;
 let n=drawFood(food.c,back.c,id);
 let data,baseFood=null;
 if(D>=1){
  locateRegions(id);data=roughen(food,n);
  // Only imported/custom shell artwork needs a pristine canvas to restore.
  baseFood=food
 }else zones=savedZones;
 if(bagged)printLabel(film.c,items[id],id);D=prev;
 return {back,film,food,baseFood,data}
}
function getActiveDiy(id){
 let cm=customMedia.get(id);
 if(cm)return {...diyState,shellImg:cm.shellImg,innerImg:cm.innerImg};
 let m=getMeta(id);
 if(m&&m.series==='diy')return {...diyState,shellImg:null,innerImg:null};
 return {...diyState,shellHex:'',shellImg:null,innerImg:null}
}
function loadCustomSlimeMedia(id,shellImg,innerImg){
 customMedia.set(id,{shellImg:shellImg||null,innerImg:innerImg||null});
 if(id===index&&scene){
  rebuildDiyTextures();
  if(broken>0&&body&&rgba)rebuild(Date.now());
  wake()
 }
}
function parseCssColorRgb(col){
 if(!col)return [210,165,110];
 let m=String(col).match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
 if(m)return [+m[1],+m[2],+m[3]];
 let c=String(col).replace('#','').trim();
 if(/^[0-9a-fA-F]{6}$/.test(c))return c.match(/../g).map(x=>parseInt(x,16));
 return [210,165,110]
}
function spawnSlimeSpecks(x,y,r,g,b,count){
 let css='rgb('+(r|0)+','+(g|0)+','+(b|0)+')';
 for(let i=0;i<count;i++){
  if(slimeSpecks.length>=MAX_SPECKS)slimeSpecks.shift();
  let a=rand()*TAU,sp=range(.35,1.8);
  slimeSpecks.push({x:x+cos(a)*range(0,9),y:y+sin(a)*range(0,9),vx:cos(a)*sp,vy:sin(a)*sp,r:range(.85,2.3),color:css,alpha:range(.72,.92)})
 }
}
function refreshBase432(){
 if(!scene||!scene.food)return;
 if(surfaceKernel){
  surfaceKernel.material();
  base432=surfaceKernel.base;
  base32=new Uint32Array(base432.buffer,base432.byteOffset,B*B);
  return
 }
 if(!baseLayer){baseLayer=makeCanvas(B,B);baseLayer.width=B;baseLayer.height=B;baseCtx=baseLayer.getContext('2d',{willReadFrequently:true})}
 baseCtx.clearRect(0,0,B,B);
 baseCtx.drawImage(scene.food.el,0,0,B,B);
 base432=baseCtx.getImageData(0,0,B,B).data;
 base32=new Uint32Array(base432.buffer)
}
function rebuildDiyTextures(){
 if(!scene||!scene.baseFood)return;
 let activeDiy=getActiveDiy(index);
 let hasShellMod=!!(activeDiy.shellImg||activeDiy.shellHex);
 if(hasShellMod||!scene.data||scene.diyApplied){
  if(scene.food===scene.baseFood)scene.food=layer(D,S,S,true);
  if(typeof applyShellDiy==='function'){
   scene.data=applyShellDiy(scene.baseFood.el,scene.food,activeDiy)
  }else{
   let sw=scene.food.el.width,sh=scene.food.el.height;
   scene.food.c.save();scene.food.c.setTransform(1,0,0,1,0,0);
   scene.food.c.clearRect(0,0,sw,sh);
   scene.food.c.drawImage(scene.baseFood.el,0,0);
   scene.food.c.restore();
   scene.data=scene.food.c.getImageData(0,0,sw,sh).data
  }
  scene.diyApplied=hasShellMod
 }
 if(baseInside){
  inside=(typeof applyInnerDiy==='function')?applyInnerDiy(baseInside,activeDiy):baseInside
 }
 refreshBase432();
 if(broken>0&&out32&&base32){out32.set(base32);dirtyBlock.fill(0);bodyReady=false}
 if(stuckShards.length){
  let seen=new Set();
  for(let s of stuckShards){
   if(!s.tile||!s.img||s.reused||seen.has(s.tile.idx))continue;
   seen.add(s.tile.idx);
   let sp=buildShardSprite(s.tile);
   if(sp){if(s.img&&s.img.dispose)s.img.dispose();s.img=sp.img;s.w=sp.w;s.h=sp.h;s.ox=sp.ox;s.oy=sp.oy;s.cr=sp.cr;s.cg=sp.cg;s.cb=sp.cb}
  }
 }
}
function releaseLayer(layer){
 const el=layer?.el;
 if(el?.close)el.close();
 else el?.dispose?.()
}
function rebuildFilmOnly(){
 if(!scene)return;
 let prev=D,savedSeed=seed;
 let dummy=layer(D),film=layer(D);
 seed=index*1351+89;
 if(isBagged()){
  pouch(dummy,film);
  if(typeof drawSealThread==='function')drawSealThread(film.c,diyState.thread);
  printLabel(film.c,items[index],index)
 }
 if(dummy.el.dispose)dummy.el.dispose();
 releaseLayer(scene.film);
 scene.film=film;seed=savedSeed;D=prev
}
function rebuildPouchLayers(){
 if(!scene)return;
 let prev=D,savedSeed=seed,savedZones=zones;
 let back=layer(D),film=layer(D),tmp=layer(D);
 seed=index*1351+89;zones=null;
 if(isBagged()){
  pouch(back,film);
  if(typeof drawSealThread==='function')drawSealThread(film.c,diyState.thread);
  printLabel(film.c,items[index],index)
 }
 drawFood(tmp.c,back.c,index);
 if(tmp.el.dispose)tmp.el.dispose();
 releaseLayer(scene.back);
 releaseLayer(scene.film);
 scene.back=back;scene.film=film;zones=savedZones;seed=savedSeed;D=prev
}
function spawnBubbles(x,y,count,spread=44,scale=1){
 for(let i=0;i<count;i++){
  if(bubbles.length>=160)break;
  let a=rand()*TAU,d=rand()*spread;
  bubbles.push({x:clamp(x+cos(a)*d,58,374),y:clamp(y+sin(a)*d*.75,62,372),vx:range(-.45,.45),vy:-range(.55,1.85)*scale,r:range(2.2,6.8)*scale,age:0,life:range(1300,2850),phase:rand()*TAU,wob:range(.003,.007)})
 }
}
function spawnSparkles(x,y,count,spread=44,palette){
 let cols=palette||['#ffffff','#8ef7ff','#ff9ee4','#c8a2ff','#ffe87c'];
 for(let i=0;i<count;i++){
  if(sparkles.length>=96)break;
  let a=rand()*TAU,sp=range(.7,3.6);
  sparkles.push({x:x+cos(a)*rand()*spread*.55,y:y+sin(a)*rand()*spread*.55,vx:cos(a)*sp,vy:sin(a)*sp-.45,r:range(3,7.2),rot:rand()*TAU,vrot:range(-.14,.14),age:0,life:range(520,1250),color:pick(cols),star:rand()<.68})
 }
}
function setDiy(patch){
 if(!patch||typeof patch!=='object')return;
 let prevBubbles=diyState.bubbles;
 Object.assign(diyState,patch);
 if(items[index])fill=hexToRgb(diyState.fillHex||items[index][5]);
 let swirlInject=patch.fillHex!==undefined&&patch.fillHex&&broken>0&&drops.length>0&&patch.shellHex===undefined&&patch.shellImg===undefined&&patch.innerImg===undefined;
 let texChanged=patch.shellHex!==undefined||patch.shellImg!==undefined||patch.innerImg!==undefined||(patch.fillHex!==undefined&&!swirlInject);
 if(swirlInject&&typeof injectColorDrops==='function'){
  injectColorDrops(216+range(-24,24),216+range(-20,20),hexToRgb(patch.fillHex),16,26);
  if(scene&&body&&rgba)rebuild(Date.now())
 }else if(texChanged&&scene){
  rebuildDiyTextures();
  if(broken>0&&body&&rgba)rebuild(Date.now())
 }
 if(patch.thread!==undefined&&scene){rebuildFilmOnly();if(!isMini)nextArt.schedule()}
 if(patch.bubbles!==undefined&&patch.bubbles>prevBubbles&&isBagged()){
  let n=patch.bubbles>=2?28:14;
  for(let i=0;i<n;i++)spawnBubbles(range(92,340),range(190,356),1,16,patch.bubbles>=2?1.15:.82);
  activeUntil=max(activeUntil,Date.now()+2600)
 }
 wake()
}
function dropColorSwirl(hex){
 let rgb=hexToRgb(hex||diyState.fillHex||(items[index]&&items[index][5])||'f4a21d');
 let pts=[...fingers.values()];
 let cx=pts.length?pts[0].x:216+range(-28,28);
 let cy=pts.length?pts[0].y:216+range(-24,24);
 broken=max(broken,1);
 if(drops.length===0){
  expose(cx,cy,38,34,0,.85);
  if(hard)splitShell(cx,cy,32,1)
 }
 if(typeof injectColorDrops==='function')injectColorDrops(cx,cy,rgb,18,26);
 if(typeof trackPlaySession==='function')trackPlaySession();
 toySound('squeeze',.35,{original:'squish'});buzz(.32);
 if(scene&&body&&rgba)rebuild(Date.now());
 wake()
}
function toggleBag(open){
 const nextOpen=(typeof open==='boolean')?open:!bagOpen;
 if(nextOpen===bagOpen)return;
 let now=Date.now();
 if(nextOpen&&scene&&scene.film){
  releaseLayer(tornFilm);
  tornFilm=scene.film;scene.film=layer(D);
  bagTearAnim=1;bagTearStart=now
 }
 bagOpen=nextOpen;
 rebuildPouchLayers();
 if(bagOpen){
  synthTear();buzz(.42);
  if(mode==='lotus')setHint('花瓣酥皮露出来啦，捏碎它！')
 }else{
  releaseLayer(tornFilm);
  tornFilm=null;bagTearAnim=0;
  sfx('bag',.33,{original:'peel'});buzz(.2);
  if(mode==='lotus'&&!broken)setHint('拆袋，听花瓣裂开');
  if(diyState.bubbles>0){
   spawnBubbles(216,315,diyState.bubbles>=2?20:10,88,diyState.bubbles>=2?1.1:.8);
   activeUntil=max(activeUntil,now+2400)
  }
 }
 lastAction=now;if(typeof refresh==='function')refresh();wake()
}
function thumbnail(id){
 let {back,film,food}=makeArt(id,.5);
 for(let a of [food,film]){back.c.drawImage(a.el,0,0,S,S);if(a.el.dispose)a.el.dispose()}
 return back.el
}
// Two independent sheets of material. The displacement field follows the food,
// the sealed film is rendered in front of it and has its own tension and return.
let recipe,body,rgba,inside,fill,mode,hard,opened=0,lastEmit=0,lastYield=0,snowTime=0;
const strain=field(),cut=field('cut'),shearX=field(),shearY=field(),sink=field('sink'),stretchX=field('stretchX'),stretchY=field('stretchY');
const cellIndexHi=gridBuffer('cellIndexHi',Uint16Array,S*S),jointHi=gridBuffer('jointHi',Float32Array,S*S),shineSideHi=gridBuffer('shineSideHi',Float32Array,S*S);
const hardModes=new Set(['egg','bar','icing','mint','nuts','root','crab','scallop','snow','chicken','tanghulu','melon','lotus','cornrib','camera']);
function shardMap(){
 let step=({egg:30,nuts:18,mint:18,bar:20,root:20,scallop:24,crab:24,chicken:24,tanghulu:22,melon:24,lotus:20,cornrib:22,camera:22})[mode]||22;
 let nx=Math.ceil(S/step)+2,total=nx*nx,points=new Array(total);
 let pxs=new Float32Array(total),pys=new Float32Array(total),pws=new Float32Array(total);
 let pid=0;
 for(let j=-1;j<nx-1;j++)for(let i=-1;i<nx-1;i++,pid++){
  let px=(i+range(.1,.9))*step,py=(j+range(.09,.91))*step,pw=range(.74,1.25);
  pxs[pid]=px;pys[pid]=py;pws[pid]=pw;
  points[pid]={idx:pid,x:px,y:py,weight:pw,state:0,loose:false,minX:S,maxX:0,minY:S,maxY:0,cx:0,cy:0,count:0}
 }
 if(surfaceKernel)surfaceKernel.tessellate(points,step,nx);
 else for(let k=0,y=0;y<S;y++){
  let row=floor(y/step)*nx;
  for(let x=0;x<S;x++,k++){
   let d=1e9,b=1e9,best=0,start=row+floor(x/step);
   for(let j=0;j<3;j++){
    let rs=start+j*nx;
    for(let i=0;i<3;i++){
     let id=rs+i,dx=x-pxs[id],dy=y-pys[id],r=dx*dx+dy*dy;
     if(r<d){b=d;d=r;best=id}else if(r<b)b=r
    }
   }
   cellIndexHi[k]=best;jointHi[k]=sqrt(b)-sqrt(d);
   let pt=points[best];
   shineSideHi[k]=pws[best]-.96;
   pt.count++;pt.cx+=x;pt.cy+=y;
   if(x<pt.minX)pt.minX=x;if(x>pt.maxX)pt.maxX=x;
   if(y<pt.minY)pt.minY=y;if(y>pt.maxY)pt.maxY=y
  }
 }
 for(let pt of points){
  if(pt.count>0){pt.cx/=pt.count;pt.cy/=pt.count}
  else{pt.cx=pt.x;pt.cy=pt.y}
 }
 return points
}
function buildShardSprite(tile){
 if(!tile||!scene||!scene.food||tile.count<18)return null;
 let pad=3,x0=max(0,tile.minX-pad),y0=max(0,tile.minY-pad);
 let x1=min(S-1,tile.maxX+pad),y1=min(S-1,tile.maxY+pad);
 let w=x1-x0+1,h=y1-y0+1;
 if(w<4||h<4||w>120||h>120)return null;
 let sc=max(1,floor(D)),cv=makeCanvas(w*sc,h*sc);
 cv.width=w*sc;cv.height=h*sc;
 let cc=cv.getContext('2d'),imgData=cc.createImageData(w*sc,h*sc),out=imgData.data;
 // Fragment sprites use the exact same 2x pixel grid as the source. Copy
 // integer texels directly instead of resampling four neighbours at weight 0.
 let src=scene.data,sw=scene.food.el.width,tidx=tile.idx;
 let solid=0,sumR=0,sumG=0,sumB=0;
 for(let py=0;py<h*sc;py++){
  let ly=y0+py/sc,sy=floor(ly);
  let row=((y0*sc+py)*sw+x0*sc)*4;
  for(let px=0;px<w*sc;px++){
   let lx=x0+px/sc,sx=floor(lx);
   if(cellIndexHi[sy*S+sx]!==tidx)continue;
   const pos=row+px*4,aSum=src[pos+3];
   if(aSum<42)continue;
   let r=src[pos],g=src[pos+1],b=src[pos+2];
   let edge=jointHi[sy*S+sx];
   // Smooth SDF anti-aliased boundary coverage — zero binary stair-step, zero white halo!
   let cov=clamp((edge+.25)/1.25,0,1);
   let outA=aSum*cov;
   if(outA<6)continue;
   solid++;sumR+=r;sumG+=g;sumB+=b;
   // Natural 3D shell-thickness edge shading derived purely from the shard's own color
   if(edge<1.9){
    let tRim=clamp(1-edge/1.9);
    let nx=lx-tile.cx,ny=ly-tile.cy,nd=hypot(nx,ny)||1;
    let lit=(nx*.65+ny*.75)/nd; // >0 bottom-right shadow, <0 top-left warm face
    let shade=lit>0?(1-tRim*.28):(.96+(1-tRim)*.04);
    r*=shade;g*=shade;b*=shade
   }
   let o=(py*w*sc+px)*4;
   out[o]=clamp(r,0,255);out[o+1]=clamp(g,0,255);out[o+2]=clamp(b,0,255);out[o+3]=clamp(outA,0,255)
  }
 }
 if(solid<24*sc){cv.dispose?.();return null}
 cc.putImageData(imgData,0,0);
 return {img:cv,w,h,pad,ox:tile.cx-(x0+w*.5),oy:tile.cy-(y0+h*.5),cr:sumR/solid,cg:sumG/solid,cb:sumB/solid}
}
function spawnStuckShard(tile,impX=0,impY=0){
 if(stuckShards.length>=MAX_SHARDS)return;
 let dx=tile.cx-impX,dy=tile.cy-impY,dd=hypot(dx,dy)||1;
 if(isMini){
  if(!tile||!scene||!scene.data||tile.count<18)return;
  let src=scene.data,sw=scene.food.el.width,sh=scene.food.el.height;
  let sr=0,sg=0,sb=0,sa=0;
  for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
   let sx=clamp(floor((tile.cx+ox*4)*D),0,sw-1),sy=clamp(floor((tile.cy+oy*4)*D),0,sh-1);
   let q=(sy*sw+sx)*4,a=src[q+3];
   if(a<40)continue;
   sr+=src[q]*a;sg+=src[q+1]*a;sb+=src[q+2]*a;sa+=a
  }
  let cr=sa>0?sr/sa:210,cg=sa>0?sg/sa:165,cb=sa>0?sb/sa:110;
  let w=max(8,min(52,tile.maxX-tile.minX+2)),h=max(8,min(52,tile.maxY-tile.minY+2));
  let rx=w*.46,ry=h*.46,sides=5+floor(rand()*2),poly=[];
  for(let i=0;i<sides;i++){
   let a=i*TAU/sides+range(-.22,.22),rr=range(.72,1.08);
   poly.push(rx*rr*cos(a),ry*rr*sin(a))
  }
  poly.push('Z');
  let fillC='rgb('+(cr|0)+','+(cg|0)+','+(cb|0)+')';
  let rimC='rgb('+((cr*.72)|0)+','+((cg*.72)|0)+','+((cb*.72)|0)+')';
  stuckShards.push({
   tile,img:null,poly,fillC,rimC,x:tile.cx,y:tile.cy,
   vx:dx/dd*range(.6,2.1)+range(-.6,.6),
   vy:dy/dd*range(.6,2.1)+range(-.6,.6),
   rot:range(-.14,.14),vrot:range(-.04,.04),
   w,h,pad:0,ox:0,oy:0,sink:0,gooCoat:0,
   cr,cg,cb,grind:0,tier:0,scale:1,baseScale:1,alpha:1,reused:false
  });
  return
 }
 let sp=buildShardSprite(tile);
 if(!sp)return;
 stuckShards.push({
  tile,img:sp.img,x:tile.cx,y:tile.cy,
  vx:dx/dd*range(.6,2.1)+range(-.6,.6),
  vy:dy/dd*range(.6,2.1)+range(-.6,.6),
  rot:range(-.14,.14),vrot:range(-.04,.04),
  w:sp.w,h:sp.h,pad:sp.pad,ox:sp.ox,oy:sp.oy,sink:0,gooCoat:0,
  cr:sp.cr,cg:sp.cg,cb:sp.cb,grind:0,tier:0,scale:1,baseScale:1,alpha:1,reused:false
 })
}
function sampleSlimeVel(x,y){
 let gi=clamp(floor(x*.5),1,N-2),gj=clamp(floor(y*.5),1,N-2),k=gj*N+gi;
 let d=depth[k],vx=0,vy=0;
 if(d>.01){let invD=1/d;vx=velX[k]*invD;vy=velY[k]*invD}
 for(let p of fingers.values()){
  let dx=x-p.x,dy=y-p.y,sq=dx*dx+dy*dy;
  if(sq>8100)continue;
  let w=1-sqrt(sq)/90;w*=w;
  vx+=p.speedX*w*.45;vy+=p.speedY*w*.45;d+=w*p.depth*.5
 }
 _svOut.vx=vx;_svOut.vy=vy;_svOut.depth=d;
 return _svOut
}
let bodyReady=false,lastMiniDraw=0;
function clearAmbientTimer(){if(ambientTimer){clearTimeout(ambientTimer);ambientTimer=0}}
function startGame(id){
 const initialBag=(typeof noPouch!=='undefined')?noPouch.has(id):(id===26);
 // Resetting a toy does not change its illustration or fracture geometry.
 // Reuse those layers unless the user also changed the packaging or artwork.
 const reuse=scene&&id===index&&bagOpen===initialBag&&!customMedia.has(id)&&
             !scene.diyApplied&&!diyState.fillHex;
 clearAmbientTimer();lastMiniDraw=lastFrame=lastRub=lastStretch=0;
 stretchStep=pairDistance=0;stopFeedback();fingers.clear();parts=[];ghosts=[];bubbles=[];sparkles=[];cameraFlash=0;cameraFlashed=false;bagTearAnim=0;bagTearStart=0;lastClink=lastBubbleSpawn=lastFuseInject=0;bodyReady=false;
 releaseLayer(tornFilm);tornFilm=null;
 let disposed=new Set();
 for(let s of stuckShards)if(s.img&&s.img.dispose&&!disposed.has(s.img)){disposed.add(s.img);s.img.dispose()}
 stuckShards=[];slimeSpecks=[];jellyRipples=[];
 if(typeof clearToppings==='function')clearToppings();
 broken=opened=started=lastEmit=lastYield=snowTime=0;shake=dxBag=dyBag=angle=0;
 if(!reuse&&scene)for(const layer of new Set([scene.food,scene.baseFood,scene.back,scene.film]))releaseLayer(layer);
 index=id;recipe=recipes[id];mode=recipe.mode;hard=hardModes.has(mode);
 let meta=getMeta(id);
 const bc=typeof BUILTIN_COUNT==='number'?BUILTIN_COUNT:200;
 if(id<bc){
  diyState.shellImg=null;diyState.innerImg=null;diyState.shellHex=''
 }else if(meta&&meta.series==='diy'){
  let cm=customMedia.get(id);
  diyState.shellHex='';diyState.shellImg=(cm&&cm.shellImg)||null;diyState.innerImg=(cm&&cm.innerImg)||null
 }
 bagOpen=initialBag;
 if(reuse){
  for(const z of zones)z.burst=false;
  for(const t of scene.tiles){t.state=0;t.loose=false}
  seed=scene.initialSeed
 }else{
  const cached=!isMini&&nextArt.take(id);
  scene=cached||makeArt(id,D);scene.diyApplied=false;
  baseInside=cached?cached.inside:interior(id);inside=baseInside;
  rebuildDiyTextures();
  scene.tiles=hard?shardMap():[];
  scene.initialSeed=seed
 }
 body=body||layer(1,B,B,true);rgba=rgba||surfaceKernel?.image||pixels(body.c,B,B);
 if(!out32||out32.buffer!==rgba.data.buffer||out32.length!==B*B)out32=new Uint32Array(rgba.data.buffer,rgba.data.byteOffset,B*B);
 if(base32&&base32.length===out32.length)out32.set(base32);else rgba.data.fill(0);
 dirtyBlock.fill(0);
 fill=hexToRgb(diyState.fillHex||items[index][5]);
 marble=hasMarble(id)?{x:216,y:196,vx:0,vy:0,r:23,rot:0}:null;
 for(let f of [strain,cut,shearX,shearY,sink,stretchX,stretchY])f.fill(0);
 resetLiquid();
 if(marble){
  for(let i=0;i<22;i++)spawnBubbles(range(88,344),range(108,356),1,14,range(.72,1.15));
  activeUntil=Date.now()+2800
 }else if(isBagged()&&diyState.bubbles>0){
  spawnBubbles(216,320,diyState.bubbles>=2?16:8,96,diyState.bubbles>=2?1.08:.78);
  activeUntil=Date.now()+2000
 }
 setHint(items[index][4]);lastAction=Date.now();refresh();
 if(!isMini)nextArt.schedule()
}
function setHint(s){if(s!==hint){hint=s;showHint(s)}}
function registerWork(n){
 broken+=n;
 if(!tried.has(index)){tried.add(index);write('tried',[...tried].join(','))}
 if(typeof trackPlaySession==='function')trackPlaySession()
}
function texel(x,y){
 return (floor(clamp(y,0,S-1)*D)*scene.food.el.width+floor(clamp(x,0,S-1)*D))*4
}
function contactZone(x,y){
 let best=null,d=1e3;
 for(let z of zones){
 let q=((x-z.x)/(z.r+9))**2+((y-z.y)/(z.rY+9))**2;
 if(q<d&&q<1.1){best=z;d=q}
 }
 return best
}
function fragments(x,y,r,n,size,dry=false){
 if(parts.length>MAX_PARTS)return;
 for(let i=0;i<n;i++){
 let t=rand()*TAU,d=r*range(.48,1.14),u=x+d*cos(t),v=y+d*sin(t),k=texel(u,v),s=scene.data;
 if(s[k+3]<100)continue;
 let color=dry?pick(['#bf7724','#ffdc82','#fff0bd','#a75b17']):'rgb('+s[k]+','+s[k+1]+','+s[k+2]+')';
 let [cr,cg,cb]=parseCssColorRgb(color);
 let darkC='rgb('+((cr*.68)|0)+','+((cg*.68)|0)+','+((cb*.68)|0)+')';
 let speed=range(1,4),sz=size*range(.28,1);
 let poly=[],count=3+floor(rand()*4);
 for(let j=0;j<count;j++){let a=j*TAU/count,rr=sz*range(.6,1.2);poly.push(rr*cos(a),rr*sin(a)*.78)}
 poly.push('Z');parts.push({x:u,y:v,vx:cos(t)*speed,vy:sin(t)*speed,t,spin:range(-.17,.17),color,darkC,poly,age:0,life:range(480,1160),stay:rand()<.49,sz})
 }
}
function fragmentsCustom(x,y,r,n,size,palette,ice=false){
 if(parts.length>MAX_PARTS_CUSTOM)return;
 for(let i=0;i<n;i++){
  let t=rand()*TAU,d=r*range(.25,1.08),u=x+d*cos(t),v=y+d*sin(t);
  let speed=range(1.2,4.4),sz=size*range(.32,1.08);
  let poly=[],count=ice?4:3+floor(rand()*4);
  for(let j=0;j<count;j++){let a=j*TAU/count+range(-.2,.2),rr=sz*range(.55,1.25);poly.push(rr*cos(a),rr*sin(a)*(ice?.88:.78))}
  poly.push('Z');
  let color=pick(palette),[cr,cg,cb]=parseCssColorRgb(color);
  let darkC='rgb('+((cr*.68)|0)+','+((cg*.68)|0)+','+((cb*.68)|0)+')';
  parts.push({x:u,y:v,vx:cos(t)*speed,vy:sin(t)*speed-(ice?.8:0),t,spin:range(-.21,.21),color,darkC,poly,age:0,life:range(520,1260),stay:rand()<.52,sz,ice})
 }
}
// Store the tear in material coordinates. Soft foods only accumulate dents.
function expose(x,y,rx,ry,turn,force){
 let c=cos(turn),s=sin(turn),r=max(rx,ry)*1.34;
 let amount=0;
 for(let j=max(2,floor((y-r)*.5));j<min(N-2,(y+r)*.5);j++)
 for(let i=max(2,floor((x-r)*.5));i<min(N-2,(x+r)*.5);i++){
 let k=j*N+i,u=i*2-x,v=j*2-y;
 let d=((u*c+v*s)/rx)**2+((v*c-u*s)/ry)**2;
 if(d>1.65)continue;
 let jag=foam[k]*3.9+gloss[k]*.17;
 let value=clamp((1-d+jag)*(mode==='bun'?1.25:3.4))*force;
 if(value<=cut[k])continue;
 amount+=value-cut[k];cut[k]=value
 }
 return amount
}
function splitShell(x,y,r,force,zone){
 let count=0,nearest=null,reach=r;
 for(let t of scene.tiles){
 let u=t.cx,v=t.cy,dx=u-x,dy=v-y;
 if(t.state===2||abs(dx)>r+60||abs(dy)>r+60)continue;
 if(zone&&(mode==='nuts'||mode==='tanghulu')&&hypot(u-zone.x,v-zone.y)>(mode==='tanghulu'?zone.r*1.55:68))continue;
 if(scene.data[texel(u,v)+3]<97)continue;
 let d=hypot(dx,dy*(mode==='egg'?1.32:1));
 if(d>r+37)continue;
 if(d<r*t.weight&&force>=.98){
 t.state=2;count++;
 if(mode!=='snow'&&(mode!=='lotus'||stuckShards.length<16))spawnStuckShard(t,x,y);
 if(t.weight<.94&&mode!=='nuts')fragments(u,v,6,1,mode==='egg'?10:8)
 }else if(force>.27){
  t.state=1;
  if(!opened&&force>=.98&&d<reach){nearest=t;reach=d}
 }
 }
 // Rings and thin shells may have a visible rim under the fingertip but
 // no tile centre inside the weighted radius. Catch just that nearest rim.
 if(!count&&nearest){
  nearest.state=2;count=1;
  if(mode!=='snow')spawnStuckShard(nearest,x,y)
 }
 return count
}
function indent(x,y,r,dx,dy,weight){
 let flex=recipe.flex,mem=recipe.memory;
 for(let j=max(2,floor((y-r)*.5));j<min(N-2,(y+r)*.5);j++)
 for(let i=max(2,floor((x-r)*.5));i<min(N-2,(x+r)*.5);i++){
 let u=i*2-x,v=j*2-y,d=(u*u+v*v)/(r*r);if(d>1)continue;
 let k=j*N+i,f=(1-d)**2,drag=flex*mem*f*.84;
 shearX[k]=clamp(shearX[k]-dx*drag,-57,57);shearY[k]=clamp(shearY[k]-dy*drag,-57,57);

 strain[k]=max(strain[k],weight*f*mem);
 }
}
function interact(p,x,y,now,first){
 // A drag can enter the food after starting on an empty part of the pouch.
 if(!p.touchedFood)first=true;
 let z=contactZone(x,y),r=recipe.radius;
 let n=0,l=0,rad=24,dir=1.46,spread=2.86,delay=0;
 let onFood=scene.data[texel(x,y)+3]>115;
 let discrete=['berries','tea','boba','honey','wine','fried','nuts','coconut','dumplings','halves','sticks','paw','tanghulu','ikura'].includes(mode)&&zones.length>0;
 let zr=z?z.r:r,zrY=z?z.rY:r;
 if(mode==='melon'&&z&&z.kind==='ice'){
  if(z.burst)return;
  z.burst=true;p.touchedFood=true;p.lastX=x;p.lastY=y;
  playClinkSafe(now,.46);
  fragmentsCustom(z.x,z.y,22,10,8.2,['#eefdff','#b6ecff','#78d5f5','#ffffff'],true);
  spawnSparkles(z.x,z.y,6,24,['#ffffff','#b8f5ff','#7de8ff']);
  splitShell(z.x,z.y,36,.85);
  opened++;registerWork(1);if(!started)started=now;
  feedback('crack',.92);lastYield=now;shake=1.2;
  return
 }
 if(discrete&&!z||!onFood&&!z)return;
 if(discrete&&z.burst)return;
 if(discrete){z.burst=true;x=z.x;y=z.y}
 if((mode==='scallop'||mode==='crab')&&!opened&&!z&&zones.length>0)return;
 if(!first&&!discrete&&hypot(x-p.lastX,y-p.lastY)<r*(mode==='bun'?.8:.46))return;
 p.lastX=x;p.lastY=y;
 switch(mode){
 case 'egg':
 n=splitShell(x,y,r*1.12,1);l=n?min(14,4+n*2):0;rad=28;dir=1.57;spread=2.7;delay=56;
 // Pressure opens the connecting fault, but never draws yolk on an intact shell.
 if(first)for(let other of fingers.values())if(other!==p&&other.open){
 let d=hypot(x-other.x,y-other.y);
 if(d<158){
 let midX=(x+other.x)*.5,midY=(y+other.y)*.5;
 splitShell(midX,midY,33,1);releasePocket(midX,midY,5,26,1.3,2,now,166)
 }
 }
 if(n&&opened<3)fragments(x,y,48,3,9);
 break;
 case 'bar':case 'mint':case 'icing':
 n=splitShell(x,y,mode==='bar'?51:r,1);l=n?min(10,n):0;rad=mode==='bar'?26:20;
 if(n)fragments(x,y,35,4,10);
 break;
 case 'bun':
 // Crumb compresses. Only a narrow, uneven seam in the crust can open.
 n=expose(x,y,36,7,-.62+range(-.13,.13),.68);
 if(n>9){fragments(x,y,30,5,3,true);if(first&&opened>0&&opened%3===0){l=2;rad=12}}
 break;
 case 'spiral':case 'palm':
 n=expose(x,y,r*1.16,r*.86,Math.atan2(y-210,x-216)+1.57,.95);
 if(n>10)fragments(x,y,42,18,mode==='palm'?11:6,true);
 if(mode==='spiral'){l=3;rad=20}
 break;
 case 'fried':n=expose(x,y,68,59,0,1);l=30;rad=30;spread=3.14;break;
 case 'sticks':case 'coconut':case 'dumplings':case 'paw':
 n=1;indent(x,y,zr*1.65,0,0,.81);
 if(mode==='coconut'){l=2;rad=16}
 break;
 case 'milk':case 'cake':
 n=first?1:0;break;
 case 'curd':case 'rice':case 'soup':
 n=expose(x,y,r*.85,r*.6,.4,.64);
 if(mode==='rice'&&x<208){l=0}else{l=mode==='soup'?10:4;rad=mode==='soup'?32:20}
 break;
 case 'citrus':
 if(!z){if(zones.length)return;n=expose(x,y,56,23,Math.atan2(y-216,x-216),.91);l=10;rad=22;break}
 if(z.burst)return;z.burst=true;
 n=expose(z.x,z.y,56,23,Math.atan2(z.y-216,z.x-216),.91);l=10;rad=22;break;
 case 'apple':n=expose(x,y,57,13,Math.atan2(y-216,x-216),.83);l=3;rad=14;break;
 case 'potato':
 n=expose(x,y,first?101:68,first?36:45,-.62,1);
 if(n>20)fragments(x,y,46,9,7);
 l=first?18:7;rad=24;dir=-.62;spread=1.3;break;
 case 'halves':n=expose(x,y,60,91,-.22,.75);l=21;rad=31;break;
 case 'nuts':n=splitShell(x,y,57,1,z);fragments(x,y,51,5,5);break;
 case 'tea':case 'boba':case 'wine':case 'honey':
 n=expose(x,y,zr*1.36,zrY*1.35,0,1);
 l=zr>20?10:4;rad=zr>20?23:13;delay=30;break;
 case 'root':n=splitShell(x,y,39,1);if(n)fragments(x,y,34,6,7);break;
 case 'crab':
 n=splitShell(x,y,52,1);if(n){l=14;rad=25;fragments(x,y,48,5,7)}break;
 case 'snow':
 if(snowTime)return;snowTime=now;n=splitShell(x,y,69,1)+1;l=28;rad=39;fragments(x,y,47,25,10);break;
 case 'berries':
 n=expose(x,y,62,58,.15,1);fragments(x,y,38,13,6);l=18;rad=26;delay=24;break;
 case 'scallop':n=splitShell(x,y,52,1);if(n){l=14;rad=29;fragments(x,y,44,8,9)}break;
 case 'peach':
 n=expose(x,y,60,39,.55,.97);l=12;rad=29;dir=.53;spread=1.68;break;
 case 'chicken':
 n=splitShell(x,y,r*1.12,1);l=n?min(14,5+n*2):0;rad=26;dir=1.48;spread=2.6;delay=36;
 if(n)fragments(x,y,42,6,9,true);
 break;
 case 'tanghulu':
 n=splitShell(x,y,zr*1.2,1,z)+expose(x,y,zr*1.1,zr*1.1,0,.95)+1;
 l=14;rad=24;spread=3.14;delay=20;
 fragmentsCustom(x,y,30,9,8,['#fff1c8','#ffcf6b','#f2a33a','#e05344'],true);
 playClinkSafe(now,.28);
 break;
 case 'melon':
 n=splitShell(x,y,r*1.06,1);
 if(n)fragmentsCustom(x,y,34,5,7,['#e5fbff','#a8ebff','#f7626b','#ff929a'],true);
 l=n?min(16,6+n*2):0;rad=26;spread=2.8;delay=28;
 break;
 case 'lotus':
 n=splitShell(x,y,r*1.08,1);
 if(n||first){fragmentsCustom(x,y,46,14,9,['#edd3dc','#d8a7b8','#f7eaee','#b87a90','#f5d078']);n=max(n,1)}
 l=0;
 break;
 case 'ikura':
 n=expose(x,y,zr*1.25,zrY*1.25,0,1)+1;
 l=9;rad=16;spread=3.14;delay=14;
 fragmentsCustom(x,y,zr*.9,6,4.5,['#ff8e2b','#ffbe5c','#e64f0c','#ffe6b0']);
 break;
 case 'cornrib':
 n=splitShell(x,y,r*1.08,1);
 if(n)fragmentsCustom(x,y,38,7,6.5,['#ffd95e','#f2b629','#c46d24','#ffe89b']);
 l=n?min(10,4+n):0;rad=24;spread=2.5;delay=30;
 break;
 case 'taro':
 n=expose(x,y,r*.92,r*.72,-.35,.9)+(first?1:0);
 if(n>8||first)fragments(x,y,40,8,7,true);
 l=8;rad=25;spread=2.4;delay=22;
 break;
 case 'ramune':
 n=1;l=4;rad=18;spread=3.14;
 spawnBubbles(x,y,first?20:12,42,1.1);
 activeUntil=max(activeUntil,now+3000);
 if(marble){
  let dx=marble.x-x,dy=marble.y-y,dd=hypot(dx,dy);
  if(dd<marble.r+54){
   let nx=dd>.1?dx/dd:1,ny=dd>.1?dy/dd:0;
   marble.vx+=nx*5.5;marble.vy+=ny*5.5;playClinkSafe(now,.4)
  }
 }
 break;
 case 'camera':
 if((z&&z.kind==='lens')||(!cameraFlashed&&hypot(x-216,y-218)<60)){
  cameraFlashed=true;cameraFlash=1;cameraFlashPos={x:z?z.x:216,y:z?z.y:218};
  // The first shutter is part of the camera's own opening cue. Other
  // shapes sharing this flash animation should never trigger a shutter.
  if(opened && (isMini||soundFor(index).hit==='camera'))synthClick();
  spawnSparkles(cameraFlashPos.x,cameraFlashPos.y,16,48,['#ffffff','#8ef7ff','#ff9ee4','#c8a2ff','#ffe87c'])
 }
 n=splitShell(x,y,z&&z.kind==='ear'?42:r*1.12,1);
 if(n||(z&&z.kind==='ear')){
  n=max(n,1);
  fragmentsCustom(x,y,42,9,8,['#f8dce8','#e7c6f5','#ffd9ea','#b8a4eb','#9be9ff']);
  spawnSparkles(x,y,10,44,['#ffffff','#a6f4ff','#ffb3e6','#d5b0ff','#fff08c'])
 }
 l=0;
 break;
 case 'jelly':
 n=first?1:0;indent(x,y,r*1.75,0,0,.92);
 spawnSparkles(x,y,first?10:4,46,['#7af3f7','#c4b5fd','#ff9de2','#e6fbff']);
 activeUntil=max(activeUntil,now+1800);l=0;
 break
 }
 if(n<.5)return;
 p.touchedFood=true;
 opened++;registerWork(1);
 if(!started)started=now;
 if(mode==='egg'&&n){
 // An exposed lower edge drains a ribbon into the bottom of the pouch.
 // It stays attached to the break while fresh yolk is still feeding it.
 let tail=clamp(354-y,16,74),tx=x+range(-13,13);
 for(let i=1;i<=4;i++){
 let v=y+tail*i/4,w=x+(tx-x)*i/4;
 
 if(v<355&&opened<10)releasePocket(w,v,1,14-i*.63,1.57,.23,now,126+i*74)
 }
 }
 if(l&&drops.length<138)releasePocket(x,y,l,rad,dir,spread,now,delay);
 if(hasSparkle(index)&&mode!=='camera'&&mode!=='jelly')spawnSparkles(x,y,first?9:5,42,['#ffffff','#a6f4ff','#ffb3e6','#d5b0ff','#fff08c']);
 if(recipe&&recipe.hit==='crystal')spawnSparkles(x,y,first?8:4,36,['#f4feff','#b8f5ff','#7de8ff','#e3d7ff']);
 if(first||discrete||now-lastYield>(hard?54:116)){
 feedback('crack',first||discrete?1:.6);lastYield=now;
 shake=hard?(first?1.9:.7):mode==='palm'?.8:.4
 }
}
function press(id,x,y,pressure=.5){
 if(x<18||x>414||y<18||y>414||fingers.size>=5||fingers.has(id))return;
 let now=Date.now();prime();
 if(mode==='lotus'&&isBagged()&&y<68){toggleBag(true);return}
 fingers.set(id,{x,y,lx:x,ly:y,startX:x,startY:y,lastX:x,lastY:y,born:now,move:now,next:now+620,drag:0,pressure,depth:.26,open:false,vx:0,vy:0,speedX:0,speedY:0});
 feedback('press',1,fingers.get(id));
 if(marble){spawnBubbles(x,y,10,28,1.05);activeUntil=max(activeUntil,now+2800)}
 else if(isBagged()&&diyState.bubbles>0){spawnBubbles(x,y,diyState.bubbles>=2?9:4,24,diyState.bubbles>=2?1.08:.78);activeUntil=max(activeUntil,now+2200)}
 if(hasSparkle(index))spawnSparkles(x,y,4,26,['#ffffff','#a6f4ff','#ffb3e6','#d5b0ff','#fff08c']);
 if(recipe&&recipe.hit==='crystal')spawnSparkles(x,y,4,22,['#f4feff','#b8f5ff','#7de8ff','#e3d7ff']);
 if(recipe&&recipe.hit==='jelly'){if(jellyRipples.length>=6)jellyRipples.shift();jellyRipples.push({x,y,age:0,life:520,r0:16,r1:68})}
 lastMiniDraw=0;lastAction=now;wake()
}
function move(id,x,y,pressure=.5){
 let p=fingers.get(id);if(!p)return;
 p.x=clamp(x,18,414);p.y=clamp(y,24,411);p.pressure=pressure;lastAction=Date.now();wake()
}
// Fingers bridge the hole in a ring or a gap between pearls. Let a first
// central press catch a nearby *real* piece if the point test missed it.
// Never move the pointer itself, snap a drag, or break an empty bag corner.
function centreContact(x,y){
 if((x-S/2)**2+(y-S/2)**2>64*64)return null;
 let edge=52,point=null;
 for(const z of zones){
  if(z.burst)continue;
  const gap=hypot(x-z.x,y-z.y)-min(z.r,z.rY);
  if(gap<edge){point=z;edge=gap}
 }
 if(point||zones.length||!hard)return point;
 for(const t of scene.tiles){
  const d=(x-t.cx)**2+(y-t.cy)**2;
  if(d<edge*edge&&t.state!==2&&scene.data[texel(t.cx,t.cy)+3]>115){
   point={x:t.cx,y:t.cy};edge=Math.sqrt(d)
  }
 }
 return point
}
function pressThrough(p,x,y,now){
 const before=opened;
 interact(p,x,y,now,true);
 if(!opened){
  const point=centreContact(x,y);
  if(point)interact(p,point.x,point.y,now,true)
 }
 if(before&&opened===before&&(scene.data[texel(x,y)+3]>110||sampleSlimeVel(x,y).depth>.06)){
  feedback('squeeze')
 }
}
function lift(id,cancel=false){
 let p=fingers.get(id);if(!p)return;
 let now=Date.now();
 if(cancel){pending=[];activeUntil=max(activeUntil,now+50)}
 if(!cancel){
 advance(p,now,16);
 if(!p.open){
 p.depth=max(.54,p.depth);pressThrough(p,p.x,p.y,now);
 indent(p.x,p.y,recipe.radius*1.47,0,0,.65)
 }
 if(ghosts.length>=5)ghosts.shift();
 ghosts.push({...p,release:now});feedback('release');
 if(recipe&&recipe.hit==='jelly'){if(jellyRipples.length>=6)jellyRipples.shift();jellyRipples.push({x:p.x,y:p.y,age:0,life:560,r0:12,r1:76})}
 }
 fingers.delete(id);lastMiniDraw=0;lastAction=now;wake()
}
function cancelAll(){
 clearAmbientTimer();fingers.clear();ghosts=[];stopFeedback();dxBag=dyBag=angle=shake=pairDistance=stretchStep=lastFrame=0;
 if(broken)activeUntil=max(activeUntil,Date.now()+60)
}
function advance(p,now,dt){
 let age=now-p.born,vx=p.x-p.lx,vy=p.y-p.ly,dist=hypot(vx,vy);
 p.speedX=clamp(vx,-25,25);p.speedY=clamp(vy,-25,25);
 p.drag+=dist;
 // Displace immediately, then yield under sustained pressure or 18–20px of
 // travel. Keep the distinct stiffness of slower recipes without a dead zone.
 const reach=clamp(recipe.delay*.69,70,170);
 p.depth=clamp(.26+age/reach+p.drag/25+(p.pressure-.5)*.29,.2,1);
 let r=recipe.radius;
 if(hard&&!p.cracked&&p.depth>.39&&mode!=='nuts'&&mode!=='snow'){
 splitShell(p.x,p.y,r,.5);p.cracked=true
 }
 if(!p.open&&p.depth>=.99){
 p.open=true;pressThrough(p,p.lx,p.ly,now);p.opened=now
 }
 if(p.open){
 if(dist>.36){
 let n=min(18,Math.ceil(dist/12));
 for(let i=1;i<=n;i++){
 let x=p.lx+vx*i/n,y=p.ly+vy*i/n;
 interact(p,x,y,now,false);indent(x,y,recipe.radius*1.72,vx/n,vy/n,.94)
 }
 for(let a of parts){let w=clamp(1-hypot(a.x-p.x,a.y-p.y)/78);a.x+=vx*w*.44;a.y+=vy*w*.44}
 if(marble&&dist>3){spawnBubbles(p.x,p.y,2,18,1.02);activeUntil=max(activeUntil,now+2600)}
 else if((mode==='jelly'||hasSparkle(index))&&dist>4&&rand()<(mode==='jelly'?.55:.42)){spawnSparkles(p.x,p.y,2,26,['#7af3f7','#c4b5fd','#ff9de2','#e6fbff','#fff08c'])}
 else if(isBagged()&&diyState.bubbles>0&&dist>4&&rand()<(diyState.bubbles>=2?.65:.28)){spawnBubbles(p.x,p.y,diyState.bubbles>=2?2:1,16,diyState.bubbles>=2?1.08:.76);activeUntil=max(activeUntil,now+2200)}
 }else if(now-p.opened<440){
 indent(p.x,p.y,r*1.62,0,0,.6+.4*clamp((now-p.opened)/354))
 }
 }else if(['ikura','boba','tea'].includes(mode)&&dist>2&&p.depth>.22){
 let n=min(10,Math.ceil(dist/14));
 for(let i=1;i<=n;i++)interact(p,p.lx+vx*i/n,p.ly+vy*i/n,now,false)
 }
 if(dist>.16){
 p.move=now;p.vx+=vx;p.vy+=vy;p.travel=(p.travel||0)+dist;
 let speed=clamp(dist/dt),gap=(hard?84:105)+noise(p.x/41,p.y/42)*28;
 if(now-lastRub>gap-speed*38&&p.travel>10){
 feedback('rub',.18+.44*speed,p);p.travel=0;lastRub=now
 }
 }else if(p.open&&now>p.next&&now-p.move>135){
 if(age<(mode==='snow'?3000:1500))feedback('hold');
 p.next=now+range(230,340)+min(650,age*.17)
 }
 p.lx=p.x;p.ly=p.y
}
function update(now,dt){
 let xs=0,ys=0,turn=0,pts=[...fingers.values()],f=1-Math.exp(-dt/52);
 let animate=(pts.length&&now-lastAction<750)||ghosts.length||activeUntil>=now;
 tickFeedback(now);
 for(let p of pts){
 advance(p,now,dt);
 xs+=clamp((p.x-p.startX)*.09+p.vx*.09,-14,14);ys+=clamp((p.y-p.startY)*.09+p.vy*.09,-14,14);
 turn+=((p.x-216)*p.vy-(p.y-216)*p.vx)*.000005;
 p.vx*=1-f;p.vy*=1-f
 }
 dxBag+=(xs/max(1,pts.length)-dxBag)*f;dyBag+=(ys/max(1,pts.length)-dyBag)*f;angle+=(clamp(turn,-.069,.069)-angle)*f;
 if(pts.length>=2){
 let [a,b]=pts,d=hypot(a.x-b.x,a.y-b.y);
 if(pairDistance&&a.open&&b.open){
 let delta=d-pairDistance;
 if(delta*stretchStep<0)stretchStep=0;
 stretchStep+=delta;
 if(abs(stretchStep)>32&&now-lastStretch>114&&now-lastCrack>85){
 let closing=stretchStep<0;
 buzz(closing?.62:hard?.4:.26);
 if(!closing&&d>166&&level>1)buzz(.26,88);
 rubSound(.53,now);lastStretch=now;stretchStep=0
 }
 }
 pairDistance=d
 }else pairDistance=stretchStep=0;
 if(broken){
 let msg=recipe.tip;
 if(index===0&&opened>6)msg='试试双指向中间挤';
 if(mode==='peach'&&opened>4)msg='再把桃泥揉回来';
 if(mode==='nuts'&&zones.every(z=>z.burst))msg='轻轻揉开栗仁';
 if(mode==='ikura'&&zones.length&&zones.every(z=>z.burst))msg='鱼籽全爆开啦，揉匀醋饭吧';
 if(mode==='tanghulu'&&zones.length&&zones.every(z=>z.burst))msg='糖衣碎完啦，再搓两下';
 if(mode==='melon'&&opened>1&&zones.some(z=>z.kind==='ice')&&zones.filter(z=>z.kind==='ice').every(z=>z.burst))msg='冰块碎啦，捏开冰镇西瓜';
 setHint(msg)
 }
 let h=dt/16.67,bagged=isBagged();
 let nextParts=[];
 for(let a of parts){
  a.age+=dt;
  if(a.age<min(590,a.life)){
   a.x+=a.vx*h;a.y+=a.vy*h;
   let fr=(bagged?.88:.81)**h;
   a.vx*=fr;a.vy=a.vy*fr+(bagged?.095:.055)*h;a.t+=a.spin*h
  }
  if(!a.ice&&pts.length){
   let sv=sampleSlimeVel(a.x,a.y);
   if(sv.depth>.16){
    for(let p of pts){
     let dd=hypot(a.x-p.x,a.y-p.y);
     if(dd<54){
      a.fuse=(a.fuse||0)+(0.012+hypot(p.speedX,p.speedY)*.008)*p.depth*h;
      a.scale=max(.35,1-a.fuse*.55)
     }
    }
    if(a.fuse>=1){
     let [cr,cg,cb]=parseCssColorRgb(a.color);
     spawnSlimeSpecks(a.x,a.y,cr,cg,cb,2);
     if(typeof injectColorDrops==='function'&&now-lastFuseInject>55){lastFuseInject=now;injectColorDrops(a.x,a.y,[cr,cg,cb],1,14,false)}
     continue
    }
   }
  }
  if(bagged)confine(a,a.sz+2,h);
  else{
   let lo=16+a.sz*.4,hi=416-a.sz*.4;
   if(a.x<lo){a.x=lo;a.vx*=-.18}else if(a.x>hi){a.x=hi;a.vx*=-.18}
   if(a.y<lo){a.y=lo;a.vy*=-.18}else if(a.y>hi){a.y=hi;a.vy*=-.18}
  }
  if(a.stay||a.age<a.life)nextParts.push(a)
 }
 parts=nextParts;
 // Retina adhered crispy shards glide, grind finer, and fuse into glossy speckled slime!
 if(stuckShards.length){
  let visc=diyState.viscosity===undefined?1:diyState.viscosity;
  let grip=visc===2?.42:visc===1?.32:.2;
  let damp=(visc===2?.72:visc===1?.79:.86)**h;
  let nextShards=[];
  for(let s of stuckShards){
   let sv=sampleSlimeVel(s.x,s.y);
   if(sv.depth>.04||pts.length){
    s.vx+=(sv.vx-s.vx)*grip*h;
    s.vy+=(sv.vy-s.vy)*grip*h
   }
   let grindAdd=0;
   for(let p of pts){
    let dx=s.x-p.x,dy=s.y-p.y,dd=hypot(dx,dy);
    if(dd<62){
     let w=(1-dd/62)**2*p.depth;
     s.vx+=(p.speedX*.34+(dd>.2?dx/dd*.18:0))*w*h;
     s.vy+=(p.speedY*.34+(dd>.2?dy/dd*.18:0))*w*h;
     s.vrot+=((dx*p.speedY-dy*p.speedX)*.00085)*w*h;
     s.gooCoat=min(1,s.gooCoat+.018*h*p.depth);
     s.sink=min(1,s.sink+.02*h*p.depth);
     if(dd<58)grindAdd+=(.0045+hypot(p.speedX,p.speedY)*.0052)*p.depth*(sv.depth>.06?1.55:.85)*h
    }
   }
   s.grind+=grindAdd;
   s.vx*=damp;s.vy*=damp;s.vrot*=.84**h;
   s.x+=s.vx*h;s.y+=s.vy*h;s.rot+=s.vrot*h;
   let pad=max(s.w,s.h)*.32*(s.scale||1);
   if(bagged)confine(s,pad,h);
   else{
    let lo=20+pad*.5,hi=412-pad*.5;
    if(s.x<lo){s.x=lo;s.vx*=-.2}else if(s.x>hi){s.x=hi;s.vx*=-.2}
    if(s.y<lo){s.y=lo;s.vy*=-.2}else if(s.y>hi){s.y=hi;s.vy*=-.2}
   }
   if(s.tier===0&&s.grind>=.46){
    if(stuckShards.length+nextShards.length<MAX_SHARDS_SPLIT){
     let perp=s.rot+Math.PI*.5,off=max(4,s.w*.2);
     for(let side of [-1,1]){
      let sc2=range(.46,.58);
      nextShards.push({
       tile:s.tile,img:s.img,poly:s.poly,fillC:s.fillC,rimC:s.rimC,x:s.x+cos(perp)*off*side,y:s.y+sin(perp)*off*side,
       vx:s.vx+cos(perp)*side*range(.7,1.6),vy:s.vy+sin(perp)*side*range(.7,1.6),
       rot:s.rot+range(-.65,.65),vrot:range(-.1,.1),
       w:s.w,h:s.h,pad:s.pad,ox:s.ox,oy:s.oy,sink:min(1,s.sink+.18),gooCoat:min(1,s.gooCoat+.12),
       cr:s.cr,cg:s.cg,cb:s.cb,grind:0,tier:1,scale:sc2,baseScale:sc2,alpha:.96,reused:true
      })
     }
     continue
    }else{
     s.tier=1;s.grind=0;s.baseScale=.55;s.scale=.55
    }
   }else if(s.tier===1&&s.grind>=1){
    if(typeof injectColorDrops==='function'&&now-lastFuseInject>55){
     lastFuseInject=now;injectColorDrops(s.x,s.y,[s.cr,s.cg,s.cb],2,16,false)
    }
    spawnSlimeSpecks(s.x,s.y,s.cr,s.cg,s.cb,4+floor(rand()*3));
    continue
   }else if(s.tier===1&&s.grind>=.42){
    let u=clamp((s.grind-.42)/.58);
    s.alpha=1-u*.65;s.scale=max(.22,s.baseScale*(1-u*.45))
   }
   nextShards.push(s)
  }
  stuckShards=nextShards
 }
 if(slimeSpecks.length){
  let dampS=.84**h;
  for(let sp of slimeSpecks){
   let sv=sampleSlimeVel(sp.x,sp.y);
   if(sv.depth>.02||pts.length){sp.vx+=(sv.vx-sp.vx)*.36*h;sp.vy+=(sv.vy-sp.vy)*.36*h}
   sp.vx*=dampS;sp.vy*=dampS;sp.x+=sp.vx*h;sp.y+=sp.vy*h;
   if(bagged)confine(sp,sp.r+2,h);
   else{sp.x=clamp(sp.x,22,410);sp.y=clamp(sp.y,22,410)}
  }
 }
 if(typeof updateToppings==='function')updateToppings(now,dt,bagged,pts,sampleSlimeVel);
 // Ambient bubbles (ramune/marble fizz, snow, DIY fizzy pouch)
 if(bagged&&(now<activeUntil||now-lastAction<950)&&(marble||(mode==='snow'&&snowTime)||diyState.bubbles>0)){
  let gap=marble?95:diyState.bubbles>=2?95:210;
  if(now-lastBubbleSpawn>gap&&bubbles.length<(marble?36:diyState.bubbles>=2?54:24)){
   lastBubbleSpawn=now;
   spawnBubbles(range(88,344),marble?range(290,362):range(316,362),marble||diyState.bubbles>=2?2:1,28,marble?1.05:diyState.bubbles>=2?1.08:.78)
  }
 }
 for(let b of bubbles){
  b.age+=dt;
  b.x+=(b.vx+sin(now*b.wob+b.phase)*.28)*h;
  b.y+=b.vy*h;
  b.vx*=.97**h;
  if(bagged){
   b.x=clamp(b.x,56,376);
   if(b.y<58){b.y=58;b.age=b.life}
  }
 }
 bubbles=bubbles.filter(b=>b.age<b.life);
 for(let sp of sparkles){
  sp.age+=dt;sp.x+=sp.vx*h;sp.y+=sp.vy*h;sp.vx*=.92**h;sp.vy=sp.vy*.92**h+.02*h;sp.rot+=sp.vrot*h
 }
 sparkles=sparkles.filter(sp=>sp.age<sp.life);
 for(let jr of jellyRipples)jr.age+=dt;
 jellyRipples=jellyRipples.filter(jr=>jr.age<jr.life);
 if(cameraFlash>0)cameraFlash=max(0,cameraFlash-dt/380);
 if(bagTearAnim>0){
  bagTearAnim=max(0,1-(now-bagTearStart)/450);
  if(bagTearAnim===0&&tornFilm){if(tornFilm.el&&tornFilm.el.dispose)tornFilm.el.dispose();tornFilm=null}
 }
 if(marble){
  if(!isMini&&animate&&tilt.enabled){
   marble.vx+=tilt.x*.48*h;marble.vy+=tilt.y*.48*h
  }
  if(animate)marble.vx+=sin(now*.0019)*.012*h;
  marble.vy+=.055*h;
  for(let p of pts){
   let dx=marble.x-p.x,dy=marble.y-p.y,dd=hypot(dx,dy),minD=marble.r+24;
   if(dd<minD){
    let nx=dd>.05?dx/dd:1,ny=dd>.05?dy/dd:0,ov=minD-dd;
    marble.x+=nx*ov*.55;marble.y+=ny*ov*.55;
    marble.vx+=nx*ov*.14+p.speedX*.38;
    marble.vy+=ny*ov*.14+p.speedY*.38;
    if(ov>3){spawnBubbles(marble.x,marble.y,3,18,.9);playClinkSafe(now,.26);buzz(.16)}
   }
  }
  marble.x+=marble.vx*h;marble.y+=marble.vy*h;
  marble.vx*=.955**h;marble.vy*=.955**h;
  marble.rot+=marble.vx*.025*h;
  let bHit=0;
  if(bagged){
   let pad=marble.r+4;
   let top=bounds[0][limitX(marble.x)]+pad,right=bounds[1][limitX(marble.y)]-pad;
   let bot=bounds[2][limitX(marble.x)]-pad,left=bounds[3][limitX(marble.y)]+pad;
   if(marble.x<left){bHit=max(bHit,abs(marble.vx));marble.x=left;marble.vx=abs(marble.vx)*.58}
   else if(marble.x>right){bHit=max(bHit,abs(marble.vx));marble.x=right;marble.vx=-abs(marble.vx)*.58}
   if(marble.y<top){bHit=max(bHit,abs(marble.vy));marble.y=top;marble.vy=abs(marble.vy)*.58}
   else if(marble.y>bot){bHit=max(bHit,abs(marble.vy));marble.y=bot;marble.vy=-abs(marble.vy)*.58}
  }else{
   if(marble.x<42){bHit=max(bHit,abs(marble.vx));marble.x=42;marble.vx=abs(marble.vx)*.52}
   else if(marble.x>390){bHit=max(bHit,abs(marble.vx));marble.x=390;marble.vx=-abs(marble.vx)*.52}
   if(marble.y<42){bHit=max(bHit,abs(marble.vy));marble.y=42;marble.vy=abs(marble.vy)*.52}
   else if(marble.y>390){bHit=max(bHit,abs(marble.vy));marble.y=390;marble.vy=-abs(marble.vy)*.52}
  }
  if(bHit>2.2)playClinkSafe(now,clamp(bHit*.08,.18,.48))
 }
 ghosts=ghosts.filter(a=>now-a.release<730);shake*=1-f;
 if(typeof hapticKick!=='undefined'&&hapticKick){
  let hd=Math.exp(-dt/58);
  hapticKick.x*=hd;hapticKick.y*=hd;hapticKick.scale*=hd;hapticKick.ring*=hd;
  if(hapticKick.ring<.002){hapticKick.x=hapticKick.y=hapticKick.scale=hapticKick.ring=0}
 }
 if(animate||pockets.length)moveFluid(now,dt);
 updateWalls(dt);
 if(animate||pockets.length||surfaceKernel?.needsResolve)rebuild(now)
}
// Soft foods are sampled through a displacement field. No cells are removed.
function deform(p,force){
 let r=recipe.radius*1.52+15,reach=r*(mode==='bun'?1.28:1),flex=recipe.flex;
 let vx=clamp((p.x-p.startX)*.36+p.vx*.26,-46,46),vy=clamp((p.y-p.startY)*.36+p.vy*.26,-46,46);
 for(let j=max(1,floor((p.y-reach)*.5));j<min(N-1,(p.y+reach)*.5);j++)
 for(let i=max(1,floor((p.x-reach)*.5));i<min(N-1,(p.x+reach)*.5);i++){
 let k=j*N+i,x=i*2-p.x,y=j*2-p.y,d=(x*x+y*y)/(reach*reach);
 if(d>1)continue;
 let t=(1-d)**3*force,b=t*flex;
 stretchX[k]+=b*(x*.43-vx*.72);stretchY[k]+=b*(y*.59-vy*.72);
 sink[k]+=t
 }
}

function rebuildMini(now){
 let source=scene.data,output=rgba.data,w=scene.food.el.width,hSrc=scene.food.el.height,ratio=D;
 let snow=snowTime?clamp((now-snowTime-105)/570):0;
 let [red,green,blue]=fill;
 let egg=mode==='egg',bread=mode==='bun',nut=mode==='nuts',boba=mode==='boba'||mode==='tea',soft=recipe.flex>.8;
 let hasInnerImg=!!getActiveDiy(index).innerImg;
 let visc=diyState.viscosity===undefined?1:diyState.viscosity;
 let wetBoost=visc===0?.86:visc===2?1.18:1.05;
 let tiles=scene.tiles;
 if(!out32||out32.buffer!==output.buffer||out32.length!==B*B)out32=new Uint32Array(output.buffer);
 if(!bodyReady&&base32&&base32.length===out32.length){out32.set(base32);dirtyBlock.fill(0)}
 let minX=B,minY=B,maxX=0,maxY=0;
 let hasSnow=snow>0,bBase=base432,b32=base32,o32=out32;
 for(let y=8;y<B-8;y++){
  let ly=y<<1,rowOff=y*N;
  for(let x=8;x<B-8;x++){
   let k=rowOff+x,lx=x<<1,pi0=ly*S+lx;
   let active=hasSnow||depth[k]!==0||stretchX[k]!==0||stretchY[k]!==0||sink[k]!==0||cut[k]!==0;
   if(!active&&hard)active=tiles[cellIndexHi[pi0]].state!==0;
   if(!active){
    if(dirtyBlock[k]){
     o32[k]=b32[k];dirtyBlock[k]=0;
     if(x<minX)minX=x;if(x+1>maxX)maxX=x+1;
     if(y<minY)minY=y;if(y+1>maxY)maxY=y+1
    }
    continue
   }
   dirtyBlock[k]=1;
   if(x<minX)minX=x;if(x+1>maxX)maxX=x+1;
   if(y<minY)minY=y;if(y+1>maxY)maxY=y+1;
   let o=k<<2;
   let dx=stretchX[k],dy=stretchY[k];
   let u=lx+dx;if(u<2)u=2;else if(u>429)u=429;
   let v=ly+dy;if(v<2)v=2;else if(v>429)v=429;
   let pi=(v|0)*S+(u|0);
   let opening=cut[k],crack=0,light=1;
   if(hard){
    let cell=tiles[cellIndexHi[pi]];
    if(cell.state===2){
     opening=1;
     if(nut&&cell.weight<.96)opening=.12;
     else if((mode==='mint'||mode==='bar')&&cell.weight<.84)opening=.24
    }else if(cell.state===1){
     let edge=jointHi[pi],cr=1-edge*.88;
     if(cr>0)crack=cr*.34;
     light+=shineSideHi[pi]*.1
    }
    if(egg&&cell.state===2){
     if(tiles[cellIndexHi[pi-2]].state!==2||tiles[cellIndexHi[pi-S*2]].state!==2)light*=.78
    }
   }
   let z=depth[k],zMix=z,mixV=mixing[k],fm=foam[k],gl=gloss[k];
   if(hasSnow){
    let sxD=lx-216,syD=ly-216,t=(snow*297-sqrt(sxD*sxD+syD*syD)+fm*180)/46;
    if(t<0)t=0;else if(t>1)t=1;
    if(t>opening)opening=t;z+=t*(1+.65*gl)
   }
   let efRaw=(z+fm*(z*3<1?z*3:1)-.042)*3.75;
   let edgeFlow=efRaw<0?0:efRaw>1?1:efRaw;
   let wet=0,wr=0,wg=0,wb=0,ax=0,ay=0;
   if(edgeFlow>0){
    let pr=red,pg=green,pb=blue;
    if(zMix>.005){
     let invZ=1/(zMix>.001?zMix:.001);
     let sr=mixR[k]*invZ;if(sr<0)sr=0;else if(sr>255)sr=255;
     let sg=mixG[k]*invZ;if(sg<0)sg=0;else if(sg>255)sg=255;
     let sb=mixB[k]*invZ;if(sb<0)sb=0;else if(sb>255)sb=255;
     if(hasSnow){
      let sw=zMix/(z>.001?z:.001);if(sw>1)sw=1;
      pr=sr*sw+red*(1-sw);pg=sg*sw+green*(1-sw);pb=sb*sw+blue*(1-sw)
     }else{pr=sr;pg=sg;pb=sb}
    }
    let f=1.36/(.38+z*.3);
    ax=(depth[k+1]-depth[k-1])*f+.065*gl;
    ay=(depth[k+N]-depth[k-N])*f+.092*gl;
    let luma=(.85+.38*ax+.44*ay)/sqrt(1+ax*ax+ay*ay);
    if(luma<0)luma=0;else if(luma>1)luma=1;
    let l2=luma*luma,l4=l2*l2,l8=l4*l4,l16=l8*l8,l32=l16*l16,l64=l32*l32;
    let edgeFade=(edgeFlow-.12)/.44;if(edgeFade<0)edgeFade=0;else if(edgeFade>1)edgeFade=1;
    let mc=1-abs(z-.22)*4.4;if(mc<0)mc=0;
    let meniscus=mc*.14*edgeFade;
    let marble=mixV/(z>.01?z:.01);
    let pinpoint=l64*(.22+.12*marble+.08*gl);
    let oz=1-z;if(oz<0)oz=0;
    let shine=(l32*.76+pinpoint+l4*.12+meniscus+.08*oz+.02)*wetBoost;
    let val=.62+.4*luma+.16*marble+fm*.66+.09*gl;
    if(index===25)shine=.34+gl*.25;
    if(index===31||index===28||index===24)shine+=.16*marble;
    if(mode==='chicken'||mode==='tanghulu'||mode==='cornrib')shine+=.16;
    else if(mode==='melon'||mode==='ikura'||mode==='ramune')shine+=.2;
    else if(mode==='taro')shine+=.11;
    else if(mode==='jelly')shine+=.22+gl*.18;
    if(shine<0)shine=0;else if(shine>1)shine=1;
    shine*=edgeFade;
    let invS=1-shine;
    wr=pr*val*invS+255*shine;wg=pg*val*invS+253*shine;wb=pb*val*invS+242*shine;
    wet=edgeFlow;
    if(edgeFlow>.05&&edgeFlow<.42)light*=1-(edgeFlow-.05)*.22
   }
   let dent=sink[k],rel=(sink[k+1]-sink[k-1]+sink[k+N]-sink[k-N])*1.45;
   if(rel<-.22)rel=-.22;else if(rel>.26)rel=.26;
   let lm=1-dent*(bread?.29:soft?.18:.115)-rel-crack;
   light*=lm<.44?.44:lm>1.32?1.32:lm;
   let srcR=0,srcG=0,srcB=0,aSum=0;
   if(dx>-.08&&dx<.08&&dy>-.08&&dy<.08&&bBase){
    srcR=bBase[o];srcG=bBase[o+1];srcB=bBase[o+2];aSum=bBase[o+3]
   }else{
    let su=clamp(u*ratio,0,w-1.001),sv=clamp(v*ratio,0,hSrc-1.001);
    let sx0=su|0,sy0=sv|0,stx=su-sx0,sty=sv-sy0;
    let sw00=(1-stx)*(1-sty),sw10=stx*(1-sty),sw01=(1-stx)*sty,sw11=stx*sty;
    let q00=(sy0*w+sx0)*4,q10=q00+4,q01=q00+w*4,q11=q01+4;
    let a00=source[q00+3],a10=source[q10+3],a01=source[q01+3],a11=source[q11+3];
    aSum=a00*sw00+a10*sw10+a01*sw01+a11*sw11;
    if(aSum>.5){
     let invA=1/aSum;
     srcR=(source[q00]*a00*sw00+source[q10]*a10*sw10+source[q01]*a01*sw01+source[q11]*a11*sw11)*invA;
     srcG=(source[q00+1]*a00*sw00+source[q10+1]*a10*sw10+source[q01+1]*a01*sw01+source[q11+1]*a11*sw11)*invA;
     srcB=(source[q00+2]*a00*sw00+source[q10+2]*a10*sw10+source[q01+2]*a01*sw01+source[q11+2]*a11*sw11)*invA
    }
   }
   let a=aSum/255,cover=opening;
   if(!hard&&mode!=='potato'&&mode!=='spiral'&&mode!=='palm'&&!bread){
    cover=max(opening,mode==='fried'?1:mode==='berries'?.87:mode==='peach'?.91:1)
   }
   if(mode==='snow')cover=max(cover,snow);
   if(mode==='berries'||mode==='peach')cover=max(cover,.88);
   if(egg&&a<.66&&wet>0&&opened<2&&ly<282)wet*=.05;
   if(egg&&opened>1&&z>.27){
    let tile=tiles[cellIndexHi[pi]];
    if(tile&&tile.state===1&&ly>203&&z>.81&&tile.weight<1.17)tile.loose=true;
    if(tile&&tile.loose)cover=max(cover,clamp((z-.16)*2.7))
   }
   let blend=wet*(a>.55?cover:1);
   if((mode==='bar'||mode==='mint')&&opening<.3&&opening>0)blend*=.2;
   if(mode==='lotus')blend=0;
   let core=opening;
   if(egg&&core>.6&&stain[k]>.04)blend=max(blend,clamp(stain[k]*2.37));
   if(boba||mode==='berries'||mode==='fried'||mode==='honey'||mode==='wine'||mode==='ikura')core*=.81;
   let under=pi*4;
   if(hasInnerImg&&(core>.04||blend>.04)){
    let rx=clamp(floor(u+ax*6.5-dx*.25),0,S-1),ry=clamp(floor(v+ay*6.5-dy*.25),0,S-1);
    under=(ry*S+rx)*4
   }
   let ink=(1-core)*(1-blend)*light,tint=core*(1-blend)*light;
   let rr,gg,bb;
   if(hasInnerImg&&blend>.04){
    let glaze=clamp(.34+wet*.18);
    rr=inside[under]*tint+(inside[under]*(1-glaze)+wr*glaze)*blend;
    gg=inside[under+1]*tint+(inside[under+1]*(1-glaze)+wg*glaze)*blend;
    bb=inside[under+2]*tint+(inside[under+2]*(1-glaze)+wb*glaze)*blend
   }else{
    rr=inside[under]*tint+wr*blend;
    gg=inside[under+1]*tint+wg*blend;
    bb=inside[under+2]*tint+wb*blend
   }
   if(mode==='camera'&&core>.2){
    let shim=.5+.5*sin((lx+ly)*.08+now*.004);
    rr+=shim*18*core;gg+=cos((lx-ly)*.07)*.5*16*core;bb+=22*core
   }
   if(boba&&opening>0){rr-=opening*7;gg-=opening*9;bb-=opening*6}
   if(egg&&blend>.04){
    let gleam=max(0,.2*gl+.074*fm+.05)*blend;
    gg+=gleam*112;bb+=gleam*40
   }
   if(mode==='potato'&&opening>0){let grain=sin(.18*lx+.26*ly+gl*4)*7*opening;rr+=grain;gg+=grain}
   if(bread&&dent>.1){let grain=fm*165*dent;rr+=grain;gg+=grain;bb+=grain}
   output[o]=srcR*ink+rr;
   output[o+1]=srcG*ink+gg;
   output[o+2]=srcB*ink+bb;
   output[o+3]=max(aSum,255*blend)
  }
 }
 if(!bodyReady){
  body.c.putImageData(rgba,0,0);bodyReady=true
 }else if(maxX>minX&&maxY>minY){
  let rx=minX>0?minX-1:0,ry=minY>0?minY-1:0;
  let ex=maxX<B?maxX+1:B,ey=maxY<B?maxY+1:B;
  let rw=ex-rx,rh=ey-ry;
  if(rw*rh>=B*B*.65){
   body.c.putImageData(rgba,0,0)
  }else{
   try{
    let subIm=body.c.createImageData(rw,rh);
    let sub32=new Uint32Array(subIm.data.buffer);
    for(let row=0;row<rh;row++){
     let srcOff=(ry+row)*B+rx;
     sub32.set(o32.subarray(srcOff,srcOff+rw),row*rw)
    }
    body.c.putImageData(subIm,rx,ry)
   }catch(_){body.c.putImageData(rgba,0,0)}
  }
 }
}
function rebuild(now){
 let source=scene.data,output=rgba.data,w=scene.food.el.width,hSrc=scene.food.el.height,ratio=D;
 if(!broken&&!fingers.size&&!ghosts.length)return;
 stretchX.set(shearX);stretchY.set(shearY);sink.set(strain);
 for(let p of fingers.values())deform(p,p.depth);
 for(let p of ghosts){
 let elapsed=now-p.release;
 let f=mode==='bun'?Math.exp(-elapsed/246):mode==='jelly'?Math.exp(-elapsed/215)*cos(elapsed*.022):Math.exp(-elapsed/146)*cos(elapsed*.014);
 deform(p,p.depth*f)
 }
 if(surfaceKernel){surfaceKernel.paint(now);return}
 if(B===N){rebuildMini(now);return}
 let snow=snowTime?clamp((now-snowTime-105)/570):0;
 let [red,green,blue]=fill;
 let egg=mode==='egg',bread=mode==='bun',nut=mode==='nuts',boba=mode==='boba'||mode==='tea',soft=recipe.flex>.8;
 let hasInnerImg=!!getActiveDiy(index).innerImg;
 let visc=diyState.viscosity===undefined?1:diyState.viscosity;
 let wetBoost=visc===0?.86:visc===2?1.18:1.05;
 let tiles=scene.tiles;
 if(!out32||out32.buffer!==output.buffer)out32=new Uint32Array(output.buffer);
 if(!bodyReady&&base32){out32.set(base32);dirtyBlock.fill(0)}
 let minX=S,minY=S,maxX=0,maxY=0;
 let hasSnow=snow>0,bBase=base432,b32=base32,o32=out32;
 for(let gy=8;gy<N-8;gy++){
  let y0=gy<<1,syOff=gy*N;
  for(let gx=8;gx<N-8;gx++){
   let k00=syOff+gx,k10=k00+1,k01=k00+N,k11=k01+1;
   let x0=gx<<1;
   let blockActive=hasSnow
    ||depth[k00]!==0||depth[k10]!==0||depth[k01]!==0||depth[k11]!==0
    ||stretchX[k00]!==0||stretchX[k10]!==0||stretchX[k01]!==0||stretchX[k11]!==0
    ||stretchY[k00]!==0||stretchY[k10]!==0||stretchY[k01]!==0||stretchY[k11]!==0
    ||sink[k00]!==0||sink[k10]!==0||sink[k01]!==0||sink[k11]!==0
    ||cut[k00]!==0||cut[k10]!==0||cut[k01]!==0||cut[k11]!==0;
   if(!blockActive&&hard){
    let r0=y0*S+x0,r1=r0+S;
    blockActive=tiles[cellIndexHi[r0]].state!==0||tiles[cellIndexHi[r0+1]].state!==0
     ||tiles[cellIndexHi[r1]].state!==0||tiles[cellIndexHi[r1+1]].state!==0
   }
   if(!blockActive){
    if(dirtyBlock[k00]){
     let r0=y0*S+x0,r1=r0+S;
     o32[r0]=b32[r0];o32[r0+1]=b32[r0+1];o32[r1]=b32[r1];o32[r1+1]=b32[r1+1];
     dirtyBlock[k00]=0;
     if(x0<minX)minX=x0;if(x0+2>maxX)maxX=x0+2;
     if(y0<minY)minY=y0;if(y0+2>maxY)maxY=y0+2
    }
    continue
   }
   dirtyBlock[k00]=1;
   if(x0<minX)minX=x0;if(x0+2>maxX)maxX=x0+2;
   if(y0<minY)minY=y0;if(y0+2>maxY)maxY=y0+2;
   let sdx0=stretchX[k00],sdx1=stretchX[k10],sdx2=stretchX[k01],sdx3=stretchX[k11];
   let sdy0=stretchY[k00],sdy1=stretchY[k10],sdy2=stretchY[k01],sdy3=stretchY[k11];
   let dp0=depth[k00],dp1=depth[k10],dp2=depth[k01],dp3=depth[k11];
   let mx0=mixing[k00],mx1=mixing[k10],mx2=mixing[k01],mx3=mixing[k11];
   let fm0=foam[k00],fm1=foam[k10],fm2=foam[k01],fm3=foam[k11];
   let gl0=gloss[k00],gl1=gloss[k10],gl2=gloss[k01],gl3=gloss[k11];
   let sk0=sink[k00],sk1=sink[k10],sk2=sink[k01],sk3=sink[k11];
   let mr0=mixR[k00],mr1=mixR[k10],mr2=mixR[k01],mr3=mixR[k11];
   let mg0=mixG[k00],mg1=mixG[k10],mg2=mixG[k01],mg3=mixG[k11];
   let mb0=mixB[k00],mb1=mixB[k10],mb2=mixB[k01],mb3=mixB[k11];
   let dGradX=depth[k00+1]-depth[k00-1],dGradY=depth[k00+N]-depth[k00-N];
   let relief=clamp((sink[k00+1]-sink[k00-1]+sink[k00+N]-sink[k00-N])*1.45,-.22,.26);
   for(let py=0;py<2;py++){
    let y=y0+py,rowOff=y*S;
    for(let px=0;px<2;px++){
     let x=x0+px,o=(rowOff+x)*4;
     let dx,dy,z,mixV,fm,gl,dent,srSum,sgSum,sbSum;
     if(py===0){
      if(px===0){dx=sdx0;dy=sdy0;z=dp0;mixV=mx0;fm=fm0;gl=gl0;dent=sk0;srSum=mr0;sgSum=mg0;sbSum=mb0}
      else{dx=(sdx0+sdx1)*.5;dy=(sdy0+sdy1)*.5;z=(dp0+dp1)*.5;mixV=(mx0+mx1)*.5;fm=(fm0+fm1)*.5;gl=(gl0+gl1)*.5;dent=(sk0+sk1)*.5;srSum=(mr0+mr1)*.5;sgSum=(mg0+mg1)*.5;sbSum=(mb0+mb1)*.5}
     }else{
      if(px===0){dx=(sdx0+sdx2)*.5;dy=(sdy0+sdy2)*.5;z=(dp0+dp2)*.5;mixV=(mx0+mx2)*.5;fm=(fm0+fm2)*.5;gl=(gl0+gl2)*.5;dent=(sk0+sk2)*.5;srSum=(mr0+mr2)*.5;sgSum=(mg0+mg2)*.5;sbSum=(mb0+mb2)*.5}
      else{dx=(sdx0+sdx1+sdx2+sdx3)*.25;dy=(sdy0+sdy1+sdy2+sdy3)*.25;z=(dp0+dp1+dp2+dp3)*.25;mixV=(mx0+mx1+mx2+mx3)*.25;fm=(fm0+fm1+fm2+fm3)*.25;gl=(gl0+gl1+gl2+gl3)*.25;dent=(sk0+sk1+sk2+sk3)*.25;srSum=(mr0+mr1+mr2+mr3)*.25;sgSum=(mg0+mg1+mg2+mg3)*.25;sbSum=(mb0+mb1+mb2+mb3)*.25}
     }
     let u=x+dx;if(u<2)u=2;else if(u>429)u=429;
     let v=y+dy;if(v<2)v=2;else if(v>429)v=429;
     let pi=(v|0)*S+(u|0);
     let ufx=u*.5,ufy=v*.5,ui=ufx|0,uy=ufy|0;
     let utx=ufx-ui,uty=ufy-uy,uitx=1-utx,uity=1-uty;
     let l00=uy*N+ui,l01=l00+N;
     let opening=cut[l00]*uitx*uity+cut[l00+1]*utx*uity+cut[l01]*uitx*uty+cut[l01+1]*utx*uty;
     let crack=0,light=1;
     if(hard){
      let cell=tiles[cellIndexHi[pi]];
      if(cell.state===2){
       opening=1;
       if(nut&&cell.weight<.96)opening=.12;
       else if((mode==='mint'||mode==='bar')&&cell.weight<.84)opening=.24
      }else if(cell.state===1){
       let edge=jointHi[pi],cr=1-edge*.88;
       if(cr>0)crack=cr*.34;
       light+=shineSideHi[pi]*.1
      }
      if(egg&&cell.state===2){
       if(tiles[cellIndexHi[pi-2]].state!==2||tiles[cellIndexHi[pi-S*2]].state!==2)light*=.78
      }
     }
     let zMix=z;
     if(hasSnow){
      let sxD=x-216,syD=y-216,t=(snow*297-sqrt(sxD*sxD+syD*syD)+fm*180)/46;
      if(t<0)t=0;else if(t>1)t=1;
      if(t>opening)opening=t;z+=t*(1+.65*gl)
     }
     let efRaw=(z+fm*(z*3<1?z*3:1)-.042)*3.75;
     let edgeFlow=efRaw<0?0:efRaw>1?1:efRaw;
     let wet=0,wr=0,wg=0,wb=0,ax=0,ay=0;
     if(edgeFlow>0){
      let pr=red,pg=green,pb=blue;
      if(zMix>.005){
       let invZ=1/(zMix>.001?zMix:.001);
       let sr=srSum*invZ;if(sr<0)sr=0;else if(sr>255)sr=255;
       let sg=sgSum*invZ;if(sg<0)sg=0;else if(sg>255)sg=255;
       let sb=sbSum*invZ;if(sb<0)sb=0;else if(sb>255)sb=255;
       if(hasSnow){
        let sw=zMix/(z>.001?z:.001);if(sw>1)sw=1;
        pr=sr*sw+red*(1-sw);pg=sg*sw+green*(1-sw);pb=sb*sw+blue*(1-sw)
       }else{pr=sr;pg=sg;pb=sb}
      }
      let f=1.36/(.38+z*.3);
      ax=dGradX*f+.065*gl;
      ay=dGradY*f+.092*gl;
      let luma=(.85+.38*ax+.44*ay)/sqrt(1+ax*ax+ay*ay);
      if(luma<0)luma=0;else if(luma>1)luma=1;
      let l2=luma*luma,l4=l2*l2,l8=l4*l4,l16=l8*l8,l32=l16*l16,l64=l32*l32;
      let edgeFade=(edgeFlow-.12)/.44;if(edgeFade<0)edgeFade=0;else if(edgeFade>1)edgeFade=1;
      let mc=1-abs(z-.22)*4.4;if(mc<0)mc=0;
      let meniscus=mc*.14*edgeFade;
      let marble=mixV/(z>.01?z:.01);
      let pinpoint=l64*(.22+.12*marble+.08*gl);
      let oz=1-z;if(oz<0)oz=0;
      let shine=(l32*.76+pinpoint+l4*.12+meniscus+.08*oz+.02)*wetBoost;
      let val=.62+.4*luma+.16*marble+fm*.66+.09*gl;
      if(index===25)shine=.34+gl*.25;
      if(index===31||index===28||index===24)shine+=.16*marble;
      if(mode==='chicken'||mode==='tanghulu'||mode==='cornrib')shine+=.16;
      else if(mode==='melon'||mode==='ikura'||mode==='ramune')shine+=.2;
      else if(mode==='taro')shine+=.11;
      else if(mode==='jelly')shine+=.22+gl*.18;
      if(shine<0)shine=0;else if(shine>1)shine=1;
      shine*=edgeFade;
      let invS=1-shine;
      wr=pr*val*invS+255*shine;wg=pg*val*invS+253*shine;wb=pb*val*invS+242*shine;
      wet=edgeFlow;
      if(edgeFlow>.05&&edgeFlow<.42)light*=1-(edgeFlow-.05)*.22
     }
     let lm=1-dent*(bread?.29:soft?.18:.115)-relief-crack;
     light*=lm<.44?.44:lm>1.32?1.32:lm;
     let srcR=0,srcG=0,srcB=0,aSum=0;
     if(dx>-.05&&dx<.05&&dy>-.05&&dy<.05&&bBase){
      srcR=bBase[o];srcG=bBase[o+1];srcB=bBase[o+2];aSum=bBase[o+3]
     }else{
      let su=clamp(u*ratio,0,w-1.001),sv=clamp(v*ratio,0,hSrc-1.001);
      let sx0=su|0,sy0=sv|0,stx=su-sx0,sty=sv-sy0;
      let sw00=(1-stx)*(1-sty),sw10=stx*(1-sty),sw01=(1-stx)*sty,sw11=stx*sty;
      let q00=(sy0*w+sx0)*4,q10=q00+4,q01=q00+w*4,q11=q01+4;
      let a00=source[q00+3],a10=source[q10+3],a01=source[q01+3],a11=source[q11+3];
      aSum=a00*sw00+a10*sw10+a01*sw01+a11*sw11;
      if(aSum>.5){
       let invA=1/aSum;
       srcR=(source[q00]*a00*sw00+source[q10]*a10*sw10+source[q01]*a01*sw01+source[q11]*a11*sw11)*invA;
       srcG=(source[q00+1]*a00*sw00+source[q10+1]*a10*sw10+source[q01+1]*a01*sw01+source[q11+1]*a11*sw11)*invA;
       srcB=(source[q00+2]*a00*sw00+source[q10+2]*a10*sw10+source[q01+2]*a01*sw01+source[q11+2]*a11*sw11)*invA
      }
     }
     let a=aSum/255;
     let cover=opening;
     if(!hard&&mode!=='potato'&&mode!=='spiral'&&mode!=='palm'&&!bread){
      cover=max(opening,mode==='fried'?1:mode==='berries'?.87:mode==='peach'?.91:1)
     }
     if(mode==='snow')cover=max(cover,snow);
     if(mode==='berries'||mode==='peach')cover=max(cover,.88);
     if(egg&&a<.66&&wet>0&&opened<2&&y<282)wet*=.05;
     if(egg&&opened>1&&z>.27){
      let tile=tiles[cellIndexHi[pi]];
      if(tile&&tile.state===1&&y>203&&z>.81&&tile.weight<1.17)tile.loose=true;
      if(tile&&tile.loose)cover=max(cover,clamp((z-.16)*2.7))
     }
     let blend=wet*(a>.55?cover:1);
     if((mode==='bar'||mode==='mint')&&opening<.3&&opening>0)blend*=.2;
     if(mode==='lotus')blend=0;
     let core=opening;
     if(egg&&core>.6&&stain[k00]>.04)blend=max(blend,clamp(stain[k00]*2.37));
     if(boba||mode==='berries'||mode==='fried'||mode==='honey'||mode==='wine'||mode==='ikura')core*=.81;
     let under=pi*4;
     if(hasInnerImg&&(core>.04||blend>.04)){
      let rx=clamp(floor(u+ax*6.5-dx*.25),0,S-1),ry=clamp(floor(v+ay*6.5-dy*.25),0,S-1);
      under=(ry*S+rx)*4
     }
     let ink=(1-core)*(1-blend)*light,tint=core*(1-blend)*light;
     let rr,gg,bb;
     if(hasInnerImg&&blend>.04){
      let glaze=clamp(.34+wet*.18);
      rr=inside[under]*tint+(inside[under]*(1-glaze)+wr*glaze)*blend;
      gg=inside[under+1]*tint+(inside[under+1]*(1-glaze)+wg*glaze)*blend;
      bb=inside[under+2]*tint+(inside[under+2]*(1-glaze)+wb*glaze)*blend
     }else{
      rr=inside[under]*tint+wr*blend;
      gg=inside[under+1]*tint+wg*blend;
      bb=inside[under+2]*tint+wb*blend
     }
     if(mode==='camera'&&core>.2){
      let shim=.5+.5*sin((x+y)*.08+now*.004);
      rr+=shim*18*core;gg+=cos((x-y)*.07)*.5*16*core;bb+=22*core
     }
     if(boba&&opening>0){rr-=opening*7;gg-=opening*9;bb-=opening*6}
     if(egg&&blend>.04){
      let gleam=max(0,.2*gl+.074*fm+.05)*blend;
      gg+=gleam*112;bb+=gleam*40
     }
     if(mode==='potato'&&opening>0){let grain=sin(.18*x+.26*y+gl*4)*7*opening;rr+=grain;gg+=grain}
     if(bread&&dent>.1){let grain=fm*165*dent;rr+=grain;gg+=grain;bb+=grain}
     output[o]=srcR*ink+rr;
     output[o+1]=srcG*ink+gg;
     output[o+2]=srcB*ink+bb;
     output[o+3]=max(aSum,255*blend)
    }
   }
  }
 }
 if(!bodyReady){
  body.c.putImageData(rgba,0,0);bodyReady=true
 }else if(maxX>minX&&maxY>minY){
  let rx=max(0,minX-1),ry=max(0,minY-1),rw=min(S,maxX+1)-rx,rh=min(S,maxY+1)-ry;
  try{body.c.putImageData(rgba,0,0,rx,ry,rw,rh)}catch(_){body.c.putImageData(rgba,0,0)}
 }
}
// The seam presses into the filling. Contact draws a temporary, curved ridge
// with highlights on the loaded side and an inset shadow below it.
function ridge(c,x,y,u,v,bend,width,strength){
 let dx=u-x,dy=v-y,d=hypot(dx,dy);if(d<12||strength<.015)return;
 local(c,x,y,Math.atan2(dy,dx),()=>{
 c.globalAlpha*=clamp(strength);
 let a=.38*d;
 shape(c,[0,0,'Q',a,bend-width,d,0,'Q',a,bend+width*.25,0,0],
 lin(c,0,0,d,0,'#fffdf700','#fffcf3cf','#fffefe00'));
 shape(c,[0,0,'Q',a,bend+width*.23,d,0,'Q',a,bend+width*.94,0,0],lin(c,0,0,d,0,'#39241300','#52392057','#51371c00'));
 shape(c,[0,0,'Q',a,bend,d,0],null,lin(c,0,0,d,0,'#ffffff00','#ffffffdf','#ffffff00'),1.1)
 })
}
function filmContact(c,p,force){
 let x=p.x-dxBag,y=p.y-dyBag;
 c.save();c.globalAlpha=clamp(force);
 if(isMini){
  c.globalAlpha*=.34;
  oval(c,x,y,46,44,'#5a3114');
  c.globalAlpha=clamp(force)*.58;
  shape(c,[x-16,y+16,'Q',x+6,y+28,x+28,y+10],null,'#fffef5',2.2);
  c.restore();return
 }
 oval(c,x,y,51,49,radial(c,x,y,51,'#4a230e68','#5d351826','#fdfaed00'));
 shine(c,x+13,y+22,29,6,.62,-.49);
 let v=hypot(p.vx,p.vy),dir=v>4?Math.atan2(-p.vy,-p.vx):Math.atan2(216-y,216-x);
 for(let j=-2;j<=2;j++){
 let t=dir+.28*j+.07*sin(x*.06+j),d=65+abs(j)*22+min(78,v*1.5);
 ridge(c,x+cos(t)*11,y+sin(t)*11,x+d*cos(t),y+d*sin(t),j*6,range(4,12),.66-.075*abs(j))
 }
 let corners=[[34,41],[395,38],[389,381],[44,392]];
 for(let [u,v] of corners){
 let d=hypot(u-x,v-y),s=clamp(1-d/235);
 ridge(c,x,y,u,v,16,14,s);ridge(c,x+14,y,u,v,-9,6,s)
 }
 c.restore()
}
function lip(c,k){
 let w=walls[k],amount=w.stretch;
 if(abs(amount)<.012)return;
 let along=w.center,across=bounds[k][limitX(along)];
 local(c,k%2?across:along,k%2?along:across,k*Math.PI*.5,()=>{
 let b=amount*25;
 c.globalAlpha=clamp(abs(amount)*1.16);
 // The translucent fold covers the outermost part of the moving mass.
 shape(c,[-119,-8,'Q',-7,2*b+16,119,-8,'Q',-5,-2*b-22,-119,-8],
 lin(c,0,-14,0,b+11,'#fffdf700','#fffef3d1','#e7dcd38c','#78492535'));
 shape(c,[-107,-5,'Q',0,2*b+14,107,-5],null,'#fffff6da',2.1);
 shine(c,-12,b*.67,67,7,.93,-.07);
 ridge(c,-99,0,32,85,-16,10,.93);ridge(c,98,1,15,81,20,12,.85)
 })
}
function membrane(c,now){
 if(isMini){
  let total=0;
  for(let k=0;k<4;k++){
   let load=max(walls[k].stretch,edgeLoad[k]);
   for(let p of fingers.values()){
    let gap=[p.y-52,380-p.x,380-p.y,p.x-50][k];
    load=max(load,clamp(1-gap/69)*p.depth)
   }
   if(load<.02)continue;
   total+=load;
   c.save();c.globalAlpha=load*.62;
   trace(c,20,k,k+1,10);paint(c,null,'#fffdf7b0',6);
   trace(c,25,k,k+1,10);paint(c,null,'#ffffffd4',1.8);
   c.restore()
  }
  if(drops.length||total>.05){
   c.save();c.globalAlpha=clamp(.14+total*.16,0,.38);
   shape(c,[96,264,'Q',212,172,332,126],null,'#fffdf4',3.2);
   shape(c,[114,296,'Q',226,226,338,162],null,'#fffef9',1.6);
   c.restore()
  }
  return
 }
 let total=0;
 for(let k=0;k<4;k++){
 lip(c,k);let load=max(walls[k].stretch,edgeLoad[k]);
 for(let p of fingers.values()){
 let gap=[p.y-52,380-p.x,380-p.y,p.x-50][k];
 load=max(load,clamp(1-gap/69)*p.depth)
 }
 if(load<.015)continue;
 total+=load;
 c.save();c.globalAlpha=load*.72;
 trace(c,17,k,k+1);paint(c,null,'#63412738',21);
 trace(c,22,k,k+1);paint(c,null,'#fffdf796',12);
 trace(c,27,k,k+1);paint(c,null,'#fffdf7bf',2.2);
 for(let j=1;j<9;j++){
 let [x,y]=edge(k,j*.1);
 ridge(c,x,y,x+(216-x)*.46+18*sin(j*37),y+(216-y)*.46+12*cos(j*17),sin(j*8)*17,8,.45)
 }
 c.restore()
 }
 if(drops.length){
 let speed=0,x=0,y=0;
 for(let p of drops){x+=p.x;y+=p.y;speed+=abs(p.vx)+abs(p.vy)}
 x/=drops.length;y/=drops.length;
 let a=clamp(speed/drops.length*.12+.12+total*.13);
 shine(c,x-34,y-18,101,14,a*.48,-.46);
 ridge(c,x-143,y+64,x+123,y-54,63,12,a*.69);
 ridge(c,x-130,y+61,x+101,y-49,58,3,a*.68)
 }
}
function drawSlimeSpecks(c){
 if(!slimeSpecks.length)return;
 c.save();
 if(!isMini&&c.ellipse){
  // Neighbouring specks originate from the same shard. Submit each batch
  // as a single path, even when hundreds of them are moving.
  let colour;
  for(const sp of slimeSpecks){
   if(colour!==sp.color){
    if(colour)c.fill();
    c.beginPath();c.fillStyle=colour=sp.color;c.globalAlpha=sp.alpha
   }
   c.moveTo(sp.x+sp.r,sp.y);
   c.ellipse(sp.x,sp.y,sp.r,sp.r*.88,0,0,TAU)
  }
  c.fill()
 }else{
  for(let sp of slimeSpecks){
   c.globalAlpha=sp.alpha;
   oval(c,sp.x,sp.y,sp.r,sp.r*.88,sp.color)
  }
 }
 c.restore()
}
function drawStuckShards(c){
 if(!stuckShards.length)return;
 c.save();
 for(let s of stuckShards){
  let scSz=s.scale===undefined?1:s.scale,al=s.alpha===undefined?1:s.alpha;
  local(c,s.x,s.y,s.rot,()=>{
   if(scSz!==1)c.scale(scSz,scSz);
   let ox=-s.w*.5-s.ox,oy=-s.h*.5-s.oy;
   let lift=(1-s.sink)*1.8;
   c.globalAlpha=.14*al;
   oval(c,1.9,2.8+lift,s.w*.46,s.h*.37,'#211006');
   c.globalAlpha=.24*al;
   oval(c,1.1,1.6+lift*.8,s.w*.38,s.h*.3,'#2b1608');
   c.globalAlpha=al;
   if(s.img){
    c.drawImage(s.img,ox,oy,s.w,s.h)
   }else if(s.poly){
    shape(c,s.poly,s.fillC,s.rimC,.95)
   }
   if(s.gooCoat>.08){
    let sc=(typeof sampleSlimeColor==='function')?sampleSlimeColor(s.x,s.y):fill;
    let ga=clamp(.32+s.gooCoat*.16,0,.48);
    c.globalAlpha=al*s.gooCoat*.74;
    oval(c,0,0,s.w*.35,s.h*.29,'rgba('+(sc[0]|0)+','+(sc[1]|0)+','+(sc[2]|0)+','+ga+')');
    c.globalAlpha=al*min(.42,s.gooCoat*.36);
    shape(c,[-s.w*.18,-s.h*.08,'Q',-s.w*.02,-s.h*.2,s.w*.14,-s.h*.06],null,'#fffaf0',1.15)
   }
  })
 }
 c.restore()
}
function strands(c){
 let visc=diyState.viscosity===undefined?1:diyState.viscosity;
 let baseStretch=['milk','cake','dumplings','potato','crab','honey','peach','rice','taro','jelly'].includes(mode);
 let oozeStretch=visc>=1&&['egg','chicken','tanghulu','melon','cornrib','berries','fried','ramune','ikura'].includes(mode);
 if((!baseStretch&&!oozeStretch)||!broken)return;
 let pts=[...fingers.values()],x,y,u,v,d,syrup=['potato','crab','honey'].includes(mode)||(oozeStretch&&!baseStretch);
 let col=mode==='taro'?'#c39af0de':mode==='jelly'?'#8bf6fadb':mode==='peach'?'#ff99adda':syrup?'rgba('+fill[0]+','+fill[1]+','+fill[2]+','+(visc===2?.84:.68)+')':'#fff8eada';
 if(diyState.fillHex)col='rgba('+fill[0]+','+fill[1]+','+fill[2]+','+(visc===2?.88:.8)+')';
 if(pts.length>=2){
  let [a,b]=pts;if(!a.open||!b.open||hypot(a.x-b.x,a.y-b.y)-hypot(a.startX-b.startX,a.startY-b.startY)<12)return;
  d=hypot(a.x-b.x,a.y-b.y);if(d<64||d>311)return;
  x=a.x-dxBag;y=a.y-dyBag;u=b.x-dxBag;v=b.y-dyBag
 }else if(pts.length===1&&(['taro','peach','jelly','milk','cake'].includes(mode)||visc>=1)){
  let a=pts[0];if(!a.open&&hypot(a.x-a.startX,a.y-a.startY)<32)return;
  x=216;y=216;u=a.x-dxBag;v=a.y-dyBag;
  d=hypot(u-x,v-y);if(d<36||d>260||hypot(a.x-a.startX,a.y-a.startY)<26)return
 }else return;
 let sc=(typeof sampleSlimeColor==='function')?sampleSlimeColor((x+u)*.5,(y+v)*.5):fill;
 if(drops.length>0||diyState.fillHex||syrup)col='rgba('+(sc[0]|0)+','+(sc[1]|0)+','+(sc[2]|0)+','+(visc===2?.88:.78)+')';
 let viscMul=visc===0?.65:visc===2?1.25:1;
 for(let j=-1;j<=1;j++){
  let y1=y+j*12,v1=v+j*18,w=(syrup?5.5:mode==='taro'?14:mode==='jelly'?12:16)*viscMul*(1-d/340);
  let m=(x+u)/2,n=(y1+v1)/2+d*.07+j*12;
  shape(c,[x,y1-w,'Q',m,n-w*.31,u,v1-w,u,v1+w,'Q',m,n+w*.31,x,y1+w],lin(c,x,y1,u,v1,'#fffae500',col,'#fff3ca00'));
  shape(c,[x,y1-w,'Q',m,n-w*.31,u,v1-w],null,mode==='jelly'?'#d8ffffb8':'#fff9e9b0',1.15)
 }
}
function drawMarble(c){
 if(!marble)return;
 let {x,y,r,rot}=marble;
 c.save();
 oval(c,x+3,y+6,r*.92,r*.82,'#0c455936');
 oval(c,x,y,r,r,radial(c,x-r*.3,y-r*.32,r*1.25,'#f5ffffd8','#8ee8faaa','#2b9ec2bf','#186d8aa8'),'#e2fbffcf',1.2);
 c.save();c.beginPath();c.arc(x,y,r-1.5,0,TAU);c.clip();
 local(c,x,y,rot,()=>{
  shape(c,[-r*.55,-r*.1,'Q',0,-r*.55,r*.6,-r*.1,'Q',0,r*.22,-r*.55,-r*.1],lin(c,-r*.5,0,r*.5,0,'#ffffff00','rgba('+fill[0]+','+fill[1]+','+fill[2]+',.58)','#ffffff00'));
  oval(c,r*.24,r*.26,r*.48,r*.32,radial(c,r*.24,r*.26,r*.5,'#dfffffdd','#54d8f255','#54d8f200'));
  oval(c,-r*.15,-r*.3,3.2,2.2,'#ffffff90');
  oval(c,r*.28,-r*.08,2.1,2.1,'#e2ffff99')
 });
 c.restore();
 shine(c,x-r*.34,y-r*.38,r*.46,r*.18,.88,-.62);
 oval(c,x-r*.48,y-r*.2,2.8,2.2,'#ffffffea');
 c.restore()
}
function ensureBubbleSprite(){
 if(bubbleSprite||typeof makeCanvas!=='function')return bubbleSprite;
 try{
  let cv=makeCanvas(32,32);cv.width=32;cv.height=32;
  let cc=cv.getContext('2d');
  oval(cc,16,16,13,13,radial(cc,11.8,11.8,15,'#ffffffd4','#c4f6ff40','#8ee3fa1c'),'#eefeffcc',1.6);
  oval(cc,11.6,11.6,3.9,2.8,'#ffffffeb',null,0,-.6);
  bubbleSprite=cv
 }catch(_){bubbleSprite=null}
 return bubbleSprite
}
function drawBubbles(c){
 if(!bubbles.length)return;
 c.save();
 if(isMini){
  for(let b of bubbles){
   let fade=clamp(min(b.age/140,(b.life-b.age)/420));
   c.globalAlpha=fade*.8;
   oval(c,b.x,b.y,b.r,b.r,'#d4f8ff32','#eefeffcc',.9);
   oval(c,b.x-b.r*.34,b.y-b.r*.34,b.r*.28,b.r*.22,'#ffffffeb')
  }
  c.restore();return
 }
 let sp=ensureBubbleSprite();
 if(sp){
  for(let b of bubbles){
   let fade=clamp(min(b.age/140,(b.life-b.age)/420));
   let sz=b.r*2.46;
   c.globalAlpha=fade*.86;
   c.drawImage(sp,b.x-sz*.5,b.y-sz*.5,sz,sz)
  }
 }else{
  for(let b of bubbles){
   let fade=clamp(min(b.age/140,(b.life-b.age)/420));
   c.globalAlpha=fade*.86;
   oval(c,b.x,b.y,b.r,b.r,'#c4f6ff44','#eefeffcc',.9);
   oval(c,b.x-b.r*.34,b.y-b.r*.34,b.r*.3,b.r*.22,'#ffffffeb',null,0,-.6)
  }
 }
 c.restore()
}
function drawSparkles(c){
 if(!sparkles.length)return;
 c.save();
 for(let sp of sparkles){
  let fade=clamp(min(sp.age/90,(sp.life-sp.age)/320));
  c.globalAlpha=fade;
  local(c,sp.x,sp.y,sp.rot,()=>{
   let r=sp.r;
   if(sp.star){
    shape(c,[0,-r,r*.28,-r*.28,r,0,r*.28,r*.28,0,r,-r*.28,r*.28,-r,0,-r*.28,-r*.28],sp.color)
   }else{
    oval(c,0,0,r*.48,r*.48,sp.color)
   }
  })
 }
 c.restore()
}
function drawJellyAura(c,now){
 let pulse=.5+.5*sin(now*.0028);
 c.save();
 c.globalCompositeOperation='lighter';
 oval(c,216,204,158+pulse*18,148+pulse*14,radial(c,216,192,168+pulse*16,'rgba(122,243,247,'+(.22+pulse*.14)+')','rgba(176,148,255,'+(.14+pulse*.09)+')','rgba(122,243,247,0)'));
 for(let i=0;i<6;i++){
  let bx=152+i*25.5,by=242+abs(i-2.5)*4;
  let sway1=sin(now*.0036+i*1.1)*13+dxBag*.35;
  let sway2=sin(now*.0042+i*1.35+1.1)*22+dxBag*.6;
  let len=92+(i===2||i===3?34:i===1||i===4?18:0)+sin(now*.0025+i)*8;
  shape(c,[bx,by,'Q',bx+sway1,by+len*.48,bx+sway2,by+len],null,i%2?'rgba(122,243,247,'+(.22+pulse*.16)+')':'rgba(198,176,255,'+(.2+pulse*.15)+')',4.5-abs(i-2.5)*.45)
 }
 c.restore()
}
function drawDarkGlow(c,now){
 let pulse=.5+.5*sin(now*.0026);
 let [r,g,b]=fill||[122,243,247];
 c.save();
 c.globalCompositeOperation='lighter';
 oval(c,216,214,164+pulse*18,158+pulse*16,radial(c,216,208,176+pulse*16,'rgba('+r+','+g+','+b+','+(.22+pulse*.14)+')','rgba(164,132,255,'+(.12+pulse*.09)+')','rgba('+r+','+g+','+b+',0)'));
 c.restore()
}
function pressureClip(c){
 const segs=isMini?10:68;
 c.beginPath();
 for(let k=0;k<4;k++){
 let wall=walls[k];
 for(let i=0;i<=segs;i++){
 let [x,y]=edge(k,i/segs),pos=k%2?y:x;
 let b=wall.stretch*12*clamp(1-((pos-wall.center)/106)**2)**2;
 x+=(216-x)*.066;y+=(216-y)*.066;
 if(k%2)x+=k===1?-b:b;else y+=k===0?b:-b;
 if(i===0&&k===0)c.moveTo(x,y);else c.lineTo(x,y)
 }}
 c.closePath();c.clip()
}
function render(c,t,now){
 let saved=seed;seed=18;
 let squeeze=0;for(let p of fingers.values())squeeze+=p.depth;
 for(let p of ghosts){let a=(now-p.release)/340;squeeze+=p.depth*cos(a*8)*Math.exp(-a*4)}
 let kx=(typeof hapticKick!=='undefined')?clamp(hapticKick.x,-5.8,5.8):0;
 let ky=(typeof hapticKick!=='undefined')?clamp(hapticKick.y,-5.8,5.8):0;
 let ks=(typeof hapticKick!=='undefined'&&hapticKick.ring>0)?(1+hapticKick.scale):1;
 const recoil=reduceMotion?0:shake;
 if(reduceMotion){kx=ky=0;ks=1}
 c.save();c.translate(216+dxBag+kx+recoil*sin(now*.07),216+dyBag+ky+recoil*cos(now*.054));c.rotate(angle);
 c.scale(ks,ks);
 if(fingers.size>=2){
 let [a,b]=fingers.values(),x=a.x-b.x,y=a.y-b.y;
 let stretch=clamp((hypot(x,y)-hypot(a.startX-b.startX,a.startY-b.startY))*.0004,-.052,.052),tilt=Math.atan2(y,x);
 c.rotate(tilt);c.scale(1+stretch,1-stretch*.66);c.rotate(-tilt)
 }
 c.scale(1+squeeze*.009+(edgeLoad[1]+edgeLoad[3])*.016,1-squeeze*.013+(edgeLoad[0]+edgeLoad[2])*.014);c.translate(-216,-216);
 let bagged=isBagged();
 if(bagged||index===0)c.drawImage(scene.back.el,0,0,S,S);
 let metaNow=getMeta(index),isDarkBg=typeof darkItems!=='undefined'&&darkItems.has(index);
 if(index===41||(metaNow&&metaNow.decor==='octopus'))drawJellyAura(c,now);
 else if(isDarkBg)drawDarkGlow(c,now);
 c.save();
 if(bagged)pressureClip(c)
 const surface=surfaceKernel?.canvas||body.el;
 c.drawImage((bodyReady&&(broken||fingers.size||ghosts.length))?surface:scene.food.el,0,0,S,S);
 drawSlimeSpecks(c);
 drawStuckShards(c);
 strands(c);
 for(let a of parts){
 local(c,a.x,a.y,a.t,()=>{
 let ps=a.scale===undefined?1:a.scale;
 if(ps!==1)c.scale(ps,ps);
 c.globalAlpha=(a.stay?.92:clamp((a.life-a.age)/310))*(a.ice?.84:1);
 let r=a.sz;
 if(a.ice){
  shape(c,a.poly,a.color,'rgba(165,228,248,.62)',.7)
 }else{
  let dc=a.darkC;
  if(!dc){let [cr,cg,cb]=parseCssColorRgb(a.color);dc=a.darkC='rgb('+((cr*.68)|0)+','+((cg*.68)|0)+','+((cb*.68)|0)+')'}
  shape(c,a.poly,a.color,dc,.65)
 }
 })
 }
 if(typeof drawToppings==='function')drawToppings(c,now);
 if(marble)drawMarble(c);
 drawBubbles(c);
 drawSparkles(c);
 if(bagged){
 c.restore();c.save();trace(c,5);c.clip();membrane(c,now);
 for(let p of fingers.values())filmContact(c,p,.21+p.depth*.79);
 for(let p of ghosts)if(now-p.release<390)filmContact(c,p,clamp(1-(now-p.release)/410)**2*.93)
 }
 c.restore();
 if(bagged)c.drawImage(scene.film.el,0,0,S,S);
 if(bagTearAnim>0&&tornFilm){
  let e=1-bagTearAnim;
  c.save();
  c.globalAlpha=bagTearAnim*bagTearAnim;
  c.translate(216+e*92,216-e*165);c.rotate(e*.28);c.translate(-216,-216);
  c.drawImage(tornFilm.el,0,0,S,S);
  c.restore()
 }
 if(jellyRipples.length){
  c.save();
  for(let jr of jellyRipples){
   let p=clamp(jr.age/jr.life),ease=1-(1-p)*(1-p),wob=sin(p*12)*.055*(1-p);
   let rx=(jr.r0+(jr.r1-jr.r0)*ease)*(1+wob),ry=(jr.r0+(jr.r1-jr.r0)*ease)*(1-wob);
   c.globalAlpha=(1-p)*.42;
   oval(c,jr.x,jr.y,rx,ry,null,isDarkBg?'#a8fbff':'#fff8f2',1.8*(1-p)+.5);
   c.globalAlpha=(1-p)*.18;
   oval(c,jr.x,jr.y,rx*.68,ry*.68,null,isDarkBg?'#d4c2ff':'#ffffff',1.1)
  }
  c.restore()
 }
 if(cameraFlash>0){
  let e=1-cameraFlash,{x:fx,y:fy}=cameraFlashPos;
  c.save();
  c.globalAlpha=cameraFlash*.55;
  oval(c,fx,fy,190,190,radial(c,fx,fy,190,'#ffffff','#9ef7ff88','#ffffff00'));
  c.globalAlpha=cameraFlash*.92;
  oval(c,fx,fy,26+e*138,26+e*138,null,'#ffffff',3.5*cameraFlash+1);
  c.restore()
 }
 c.restore();seed=saved;
 let isDark=typeof darkItems!=='undefined'&&darkItems.has(index);
 for(let p of fingers.values()){
 if(index>=24){
 oval(t,p.x,p.y,19,19,isDark?'#7af3f728':'#ffffff20',isDark?'#a8fbff':'#fff8ee',1.5);
 if(!p.open){t.beginPath();t.arc(p.x,p.y,19,-Math.PI/2,p.depth*TAU-Math.PI/2);paint(t,null,isDark?'#6be8f2':'#c53924',2.5)}
 }else oval(t,p.x,p.y,15,15,'#fff7e360','#4b392c33',1.5)
 }
 for(let p of ghosts){
 let f=(now-p.release)/350;if(f>1)continue;t.save();t.globalAlpha=clamp(1-f)*.49;
 oval(t,p.x,p.y,12+f*28,12+f*28,null,isDark?'#8ef7ff':'#fff8e6',1.7);t.restore()
 }
 if(typeof hapticKick!=='undefined'&&hapticKick.ring>.05){
  let e=1-hapticKick.ring;
  t.save();t.globalAlpha=hapticKick.ring*.72;
  oval(t,hapticKick.rx,hapticKick.ry,16+e*58,16+e*58,null,isDark?'#7af3f7':'#fff6e2',2.4*hapticKick.ring+.8);
  t.restore()
 }
 if(typeof drawShaker==='function')drawShaker(t,now)
}
let ticking=false;
function wake(){clearAmbientTimer();if(!ticking){ticking=true;requestAnimationFrame(frame)}}
function frame(timestamp){
 ticking=false;if(!playing())return;
 let now=Date.now(),clock=timestamp||now,elapsed=clock-lastFrame;
 let dt=elapsed>90||!lastFrame?16.67:clamp(elapsed,1,34);lastFrame=clock;
 let shardsMoving=stuckShards.some(s=>abs(s.vx)+abs(s.vy)>.05);
 let topActive=typeof hasActiveToppings==='function'&&hasActiveToppings();
 let isDarkFrame=typeof darkItems!=='undefined'&&darkItems.has(index);
 let kickActive=typeof hapticKick!=='undefined'&&hapticKick.ring>.04;
 let marbleMoving=!!(marble&&(abs(marble.vx)+abs(marble.vy)>.1));
 // Stop painting an unmoving finger once the last hold pulse has passed.
 // Any pointer or sensor change will schedule a new frame immediately.
 let pressing=fingers.size&&now-lastAction<(mode==='snow'?3100:1600);
 let recent=(broken&&now-lastAction<760)||(index>=24&&beatLog.length&&now-beatLog[beatLog.length-1][0]<1100);
 let activeMotion=pressing||ghosts.length||pending.length||pockets.length||bubbles.length||sparkles.length||jellyRipples.length||cameraFlash>0||bagTearAnim>0||marbleMoving||shardsMoving||topActive||kickActive||now<activeUntil||recent;
 let ambientOnly=!activeMotion&&!reduceMotion&&(isDarkFrame||mode==='jelly');
 if(activeMotion){
  if(isMini&&now-lastMiniDraw<28){wake();return}
  lastMiniDraw=now;
  update(now,dt);redraw(now,elapsed);wake()
 }else if(ambientOnly){
  redraw(now);
  ambientTimer=setTimeout(()=>{ambientTimer=0;if(playing())wake()},isMini?80:55)
 }else{
  update(now,dt);redraw(now)
 }
}
