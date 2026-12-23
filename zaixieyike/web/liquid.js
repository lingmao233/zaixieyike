// Liquid is stored as finite parcels. Only a newly opened pocket releases more.
// A smooth surface is reconstructed from the parcels after the contact solve.
const N=216,NN=N*N,field=name=>gridBuffer(name,Float32Array,NN);
const stain=field('stain'),depth=field('depth'),mixing=field('mixing'),foam=field('foam'),gloss=field('gloss');
const velX=field('velX'),velY=field('velY'),foamBase=field(),glossBase=field();
const mixR=field('mixR'),mixG=field('mixG'),mixB=field('mixB');
const stainR=field('stainR'),stainG=field('stainG'),stainB=field('stainB');
const _svOut={vx:0,vy:0,depth:0};
for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
 foamBase[k]=noise(x*.09,y*.08)*.105+noise(x*.35,y*.41)*.032;
 glossBase[k]=noise(x*.049,y*.065)
}
function blendPigment(r1,g1,b1,r2,g2,b2,t){
 let s=1-t;
 return [clamp(r1*s+r2*t,0,255),clamp(g1*s+g2*t,0,255),clamp(b1*s+b2*t,0,255)]
}
function sampleInitialParcelRgb(x,y,explicitRgb){
 if(explicitRgb&&explicitRgb.length>=3){
  return [clamp(explicitRgb[0]+range(-4,4),0,255),clamp(explicitRgb[1]+range(-4,4),0,255),clamp(explicitRgb[2]+range(-4,4),0,255)]
 }
 let meta=(typeof getMeta==='function')?getMeta(index):(typeof extraMeta!=='undefined'&&extraMeta[index])||null;
 let [fr,fg,fb]=fill||[244,162,29];
 if(meta&&meta.series==='diy'&&meta.fill2&&rand()<.5&&typeof hexToRgb==='function'){
  [fr,fg,fb]=hexToRgb(meta.fill2);
  return [clamp(fr+range(-6,6),0,255),clamp(fg+range(-6,6),0,255),clamp(fb+range(-6,6),0,255)]
 }
 if(inside){
  let u=(clamp(floor(y),0,S-1)*S+clamp(floor(x),0,S-1))*4;
  let rich=['bar','mint','crab','rice','taro','chicken','camera','jelly'].includes(mode)||(typeof darkItems!=='undefined'&&darkItems.has(index));
  let wt=mode==='egg'?range(.12,.22):rich?range(.32,.48):.24;
  [fr,fg,fb]=blendPigment(fr,fg,fb,inside[u],inside[u+1],inside[u+2],wt)
 }
 return [clamp(fr+range(-7,7),0,255),clamp(fg+range(-7,7),0,255),clamp(fb+range(-7,7),0,255)]
}
function sampleSlimeColor(x,y){
 let gi=clamp(floor(x*.5),1,N-2),gj=clamp(floor(y*.5),1,N-2),k=gj*N+gi;
 let d=depth[k];
 if(d>.01)return [clamp(mixR[k]/d,0,255),clamp(mixG[k]/d,0,255),clamp(mixB[k]/d,0,255)];
 return fill||[244,162,29]
}
let drops=[],pockets=[],activeUntil=0,edgeLoad=[0,0,0,0];
const bounds=Array.from({length:4},()=>new Float32Array(S));
function seal(){
 for(let k=0;k<4;k++){
 let side=bounds[k];
 for(let j=0;j<S;j++){
 let t=clamp([(j-23)/386,(j-19)/377,(401-j)/367,(410-j)/381][k]);
 let [x,y]=edge(k,t);side[j]=(k%2?x:y)+[21,-12,-12,12][k]
 }}
}
seal();
// Each welded seam yields locally, then relaxes after the load is removed.
const walls=Array.from({length:4},()=>({center:216,stretch:0,speed:0,load:0,target:216}));
function pressWall(k,pos,force){
 let w=walls[k];
 if(force>w.load){w.target=clamp(pos,67,367);w.load=force}
}
function updateWalls(ms){
 let dt=clamp(ms/16.67,.2,2);
 if(typeof isBagged==='function'&&!isBagged()){
  for(let k=0;k<4;k++){
   let w=walls[k];
   w.center+=(216-w.center)*min(1,dt*.22);
   w.speed*=0.6**dt;
   w.stretch*=.72**dt;
   w.load=0
  }
  return
 }
 for(let p of fingers.values()){
 for(let k=0;k<4;k++){
 let coord=k%2?p.y:p.x;
 let gap=(k%2?p.x:p.y)-bounds[k][limitX(coord)];
 if(k===1||k===2)gap=-gap;
 pressWall(k,coord,clamp(1-gap/85)*p.depth)
 }}
 for(let k=0;k<4;k++){
 let w=walls[k];
 w.center+=(w.target-w.center)*min(1,dt*.31);
 w.speed+=(w.load-w.stretch)*.14*dt;w.speed*=.69**dt;
 w.stretch=clamp(w.stretch+w.speed*dt,-.14,1.06);
 w.load=0
 }
}
function limitX(x){return clamp(floor(x),0,431)}
function confine(a,pad,dt){
 if(typeof isBagged==='function'&&!isBagged()){
  let lo=18+pad,hi=414-pad;
  if(a.x<lo){a.x=lo;if(a.vx<0)a.vx*=-.18}
  else if(a.x>hi){a.x=hi;if(a.vx>0)a.vx*=-.18}
  if(a.y<lo){a.y=lo;if(a.vy<0)a.vy*=-.18}
  else if(a.y>hi){a.y=hi;if(a.vy>0)a.vy*=-.18}
  return
 }
 for(let k=0;k<4;k++){
 let axis=k%2?'x':'y',v=k%2?'vx':'vy',other=k%2?'vy':'vx';
 let s=k===1||k===2?-1:1;
 let u=limitX(k%2?a.y:a.x),bar=bounds[k][u]+pad*s;
 if((a[axis]-bar)*s>=0)continue;
 let impulse=min(32,abs(a[v]));
 let d=clamp((bar-a[axis])*s,0,20);
 a[axis]=bar;
 if(impulse>.42||d>1.5)pressWall(k,u,clamp(impulse*.23+d*.13));
 if(a[v]*s<0)a[v]*=-.13;
 a[other]+=clamp((impulse+d)*.29,0,4)*(u>216?1:-1)*dt;
 edgeLoad[k]=min(1,edgeLoad[k]+(.024*max(0,impulse-.68)+.037*max(0,d-.9))*dt)
 }
}
function releasePocket(x,y,mass,radius,dir,spread,now,delay=0){
 if(!recipe.flow||!mass)return;
 pockets.push({x,y,count:mass,i:0,r:radius,dir,spread,time:now+delay,period:clamp(310/mass,6,64)});
 activeUntil=max(activeUntil,now+delay+1650)
}
const MAX_DROPS=(typeof mini!=='undefined'&&mini)?96:160;
function parcel(x,y,r,dir,speed,rgb){
 if(drops.length>=MAX_DROPS)return;
 let [cr,cg,cb]=sampleInitialParcelRgb(x,y,rgb);
 let p={x,y,r,vx:cos(dir)*speed,vy:sin(dir)*speed,m:range(.1,1),age:0,cr,cg,cb};
 confine(p,r*.55,0);drops.push(p)
}
function injectColorDrops(x,y,rgb,count=10,radius=24,flush=true){
 if(!rgb||rgb.length<3||!count)return;
 let overflow=drops.length+count-MAX_DROPS;
 if(overflow>0)drops.splice(0,overflow);
 for(let i=0;i<count;i++){
  let dir=rand()*TAU,sp=range(.55,2.25),rr=radius*range(.74,1.18);
  let ox=x+range(-8,8),oy=y+range(-8,8);
  parcel(ox,oy,rr,dir,sp,rgb)
 }
 activeUntil=max(activeUntil,Date.now()+2200);
 if(flush&&drops.length)drawSurface(1)
}
function drawSurface(step){
 depth.fill(0);mixing.fill(0);mixR.fill(0);mixG.fill(0);mixB.fill(0);velX.fill(0);velY.fill(0);
 let visc=(typeof diyState!=='undefined'&&diyState.viscosity!==undefined)?diyState.viscosity:1;
 let dome=visc===0?.93:visc===2?1.12:1.04;
 let tall=index===0?.79:(mode==='chicken'||mode==='tanghulu'||mode==='melon'||mode==='ramune'||mode==='cornrib'||mode==='taro'||mode==='jelly')?.95:.91;
 for(let p of drops){
 let size=p.r*(.56+.44*clamp(p.age/135)),rx=size*.68*dome,invRx=1/rx,invRy=1/(rx*tall),ry=rx*tall;
 let cx=p.x*.5,cy=p.y*.5,fromX=max(1,floor(cx-rx)),toX=min(N-2,Math.ceil(cx+rx)),fromY=max(1,floor(cy-ry)),toY=min(N-2,Math.ceil(cy+ry));
 let pvx=p.vx,pvy=p.vy,pcr=p.cr,pcg=p.cg,pcb=p.cb,pm=p.m;
 let wave=.82*(1+.048*sin(p.age*.0065+pm*6.283)*(abs(pvx)+abs(pvy)>.12?1:.35));
 if(surfaceKernel){
  surfaceKernel.splat(cx,cy,rx,ry,wave,pvx,pvy,pm,pcr,pcg,pcb);
  continue
 }
 for(let j=fromY;j<=toY;j++){
 let dyN=(j-cy)*invRy,w=1-dyN*dyN;
 for(let i=fromX,k=j*N+i;i<=toX;i++,k++){
 let dxN=(i-cx)*invRx,v=w-dxN*dxN+foam[k]*.33+gloss[k]*.088;if(v<=0)continue;
 let h=v*v*wave;depth[k]+=h;mixing[k]+=h*pm;
 mixR[k]+=h*pcr;mixG[k]+=h*pcg;mixB[k]+=h*pcb;
 velX[k]+=h*pvx;velY[k]+=h*pvy
 }}
 }
}
function moveFluid(now,ms){
 let step=clamp(ms/16.67,.25,2.1);
 for(let k=0;k<4;k++)edgeLoad[k]*=Math.pow(.85,step);
 for(let e of pockets){
 while(e.i<e.count&&now>=e.time){
 let dir=e.dir+range(-1,1)*e.spread;
 let speed=range(.42,1.95)*(1+.23*recipe.flow);
 if(e.i%5===1)speed*=1.54;
 let r=e.r*range(.73,1.19);
 if(e.r<=14&&mode==='egg'){
 speed*=.19;
 expose(e.x,e.y,e.r*.65,e.r*1.15,0,1)
 }
 parcel(e.x+range(-4,4),e.y+range(-4,4),r,dir,speed);
 e.i++;e.time+=e.period
 }}
 pockets=pockets.filter(p=>p.i<p.count);
 if(!drops.length)return;
 let flow=recipe.flow;
 let unbagged=typeof isBagged==='function'&&!isBagged();
 let visc=(typeof diyState!=='undefined'&&diyState.viscosity!==undefined)?diyState.viscosity:1;
 let frBase=visc===0?(unbagged?.72:.765):visc===2?(unbagged?.55:.62):(unbagged?.62:.69);
 let gravMul=visc===0?1.25:visc===2?.52:.88;
 let coh=visc===0?.075:visc===2?.34:.23;
 let memMul=visc===0?.82:visc===2?1.36:1.18;
 let rangeSqMul=visc===0?4.6:visc===2?6.4:5.5,rangeMul=sqrt(rangeSqMul);
 let friction=Math.pow(frBase+.09*flow,step);
 let grav=(unbagged?.075:.137)*flow*gravMul*step;
 const tiltForce=!mini&&tilt.enabled?step*(.28+.28*flow)*gravMul:0;
 const gx=tiltForce?tilt.x*tiltForce:0,gy=tiltForce?tilt.y*tiltForce:0;
 let fGrip=visc===2?.62:.54;
 let maxV=0,minAge=1e9,hadPockets=pockets.length>0;
 for(let a of drops){
 a.age+=ms;
 if(a.age<minAge)minAge=a.age;
 a.vx*=friction;a.vy*=friction;
 a.vx+=gx;
 a.vy+=gy+grav*clamp(1-a.age/1150);
 for(let p of fingers.values()){
 let x=a.x-p.x,y=a.y-p.y,d=sqrt(x*x+y*y)+.04,q=clamp(1-d/93);
 let eff=q*q*(.35+flow*.58)/step;
 a.vx+=p.speedX*eff*fGrip;a.vy+=p.speedY*eff*fGrip;
 let press=clamp(1-d/41)*.38*p.depth*step*clamp(1-(now-(p.opened||p.born))/480);
 a.vx+=press*x/d;a.vy+=press*y/d
 }
 }
 let dn=drops.length;
 for(let i=0;i<dn;i++){
 let a=drops[i],ax=a.x,ay=a.y,ar=a.r;
 for(let j=i+1;j<dn;j++){
 let b=drops[j],r=(ar+b.r)*.491,rMax=r*rangeMul;
 let x=ax-b.x;if(x>rMax||x<-rMax)continue;
 let y=ay-b.y;if(y>rMax||y<-rMax)continue;
 let sq=x*x+y*y;if(sq>rMax*rMax)continue;
 let d=sqrt(sq)+.05,q=clamp((r-d)/r,-.28,.89);
 let f=q*(q>0?.48:coh)*step/d,dx=x*f,dy=y*f;
 a.vx+=dx;a.vy+=dy;b.vx-=dx;b.vy-=dy;
 if(d<r*1.55){
  let dvx=a.vx-b.vx,dvy=a.vy-b.vy;
  let relV=sqrt(dvx*dvx+dvy*dvy),w=clamp(1-d/(r*1.55));
  let rate=clamp((.004+relV*.018)*w*step,.002,.065)*.5;
  let dr=(b.cr-a.cr)*rate,dg=(b.cg-a.cg)*rate,db=(b.cb-a.cb)*rate;
  a.cr+=dr;a.cg+=dg;a.cb+=db;
  b.cr-=dr;b.cg-=dg;b.cb-=db
 }
 }}
 for(let a of drops){
 let spd=abs(a.vx)+abs(a.vy);if(spd>maxV)maxV=spd;
 let s=min(1,12/(.01+sqrt(a.vx*a.vx+a.vy*a.vy)));
 a.x+=a.vx*s*step;a.y+=a.vy*s*step;
 confine(a,2+a.r*.48,step)
 }
 if(!hadPockets&&fingers.size===0&&maxV<.015&&minAge>145)return;
 drawSurface(step);
 // A thin coating sticks to the food, bridging separated streams.
 let memory=(({egg:.38,peach:.41,berries:.39,potato:.3,chicken:.42,tanghulu:.36,melon:.38,ikura:.34,cornrib:.35,taro:.44,ramune:.28,jelly:.32})[mode]||.17)*memMul;
 if(surfaceKernel){surfaceKernel.coat(memory,step);return}
 for(let j=20;j<N-18;j++)for(let k=j*N+16;k<(j+1)*N-16;k++){
 let prev=stain[k],z=depth[k];
 if(z===0&&prev===0)continue;
 if(z>0){
  let sr=mixR[k]/z,sg=mixG[k]/z,sb=mixB[k]/z;
  let wIn=clamp(z/(z+prev+.08),0,1);
  if(prev<=.001){stainR[k]=sr;stainG[k]=sg;stainB[k]=sb}
  else{stainR[k]+=(sr-stainR[k])*wIn;stainG[k]+=(sg-stainG[k])*wIn;stainB[k]+=(sb-stainB[k])*wIn}
 }
 let keep=max(prev*(1-.00045*step),min(memory,z*.42));
 stain[k]=keep;
 mixR[k]+=stainR[k]*keep;mixG[k]+=stainG[k]*keep;mixB[k]+=stainB[k]*keep;
 depth[k]=z+keep;mixing[k]+=.35*keep
 }
}
function resetLiquid(){
 for(let w of walls){w.stretch=w.speed=w.load=0;w.target=w.center=216}
 drops=[];pockets=[];activeUntil=0;depth.fill(0);stain.fill(0);mixing.fill(0);edgeLoad.fill(0);
 velX.fill(0);velY.fill(0);
 mixR.fill(0);mixG.fill(0);mixB.fill(0);stainR.fill(0);stainG.fill(0);stainB.fill(0);
 foam.set(foamBase);gloss.set(glossBase)
}
