// Coordinates in the pouch are in logical units, 432 × 432.
const S=432, TAU=2*Math.PI, {sin,cos,sqrt,pow,abs,min,max,floor,hypot}=Math;
let seed=9;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+(b-a)*rand(),pick=a=>a[floor(rand()*a.length)],clamp=(v,a=0,b=1)=>min(b,max(a,v));
const table=Float32Array.from({length:65536},()=>rand()-.5);
const INV32=1/4294967296;
function noise(x,y){
 let i=floor(x),j=floor(y),u=x-i,v=y-j,k=(j*256+i)&65535;
 u*=u*(3-2*u);v*=v*(3-2*v);
 return (table[k]*(1-u)+table[k+1&65535]*u)*(1-v)+(table[k+256&65535]*(1-u)+table[k+257&65535]*u)*v
}
// Precomputed tileable 256×256 grain LUTs using periodic octave freqs (never touches rand()/seed).
const roughFine=new Float32Array(65536),roughCoarse=new Float32Array(65536),roughSum=new Float32Array(65536);
(function(){
 const f1=154/256,c1=36/256,c2=13/256,c3=6/256;
 for(let y=0,k=0;y<256;y++){
  let yf=y*f1,yc1=y*c1,yc2=y*c2,yc3=y*c3;
  for(let x=0;x<256;x++,k++){
   let f=.8*noise(x*f1,yf),co=.77*noise(x*c1,yc1)+.82*noise(x*c2,yc2)+.9*noise(x*c3,yc3);
   roughFine[k]=f;roughCoarse[k]=co;roughSum[k]=f+co
  }
 }
})();
function fastNoise(x,y){
 let sx=x+65536,sy=y+65536,i=sx|0,j=sy|0,u=sx-i,v=sy-j,k=((j&255)<<8)|(i&255);
 u*=u*(3-2*u);v*=v*(3-2*v);
 let a=table[k],b=table[(k+1)&65535],c0=table[(k+256)&65535],d0=table[(k+257)&65535];
 let e=a+(b-a)*u;return e+(c0+(d0-c0)*u-e)*v
}
function layer(scale=1,w=S,h=S,readback=false){
 const cw=Math.round(w*scale),ch=Math.round(h*scale);
 let el=makeCanvas(cw,ch);el.width=cw;el.height=ch;
 let c=readback&&!mini?el.getContext('2d',{willReadFrequently:true}):el.getContext('2d');
 c.scale(scale,scale);return {el,c,scale}
}
function pixels(c,w,h){
 if(c.createImageData)return c.createImageData(w,h);
 return c.getImageData(0,0,w,h)
}
function wood(l){
 let {el,c}=l,w=el.width,h=el.height,im=pixels(c,w,h),d=im.data;
 let invW=1/w,invH=1/h,aspect=w<h?w*invH:1,ws=(seed^0x51a7beef)>>>0;
 for(let y=0,k=0;y<h;y++){
  let b=y*invH,bt=b*920,dyL=(b-.33)*(b-.33),dyE=(b-.5)*(b-.5),edgeB=1-b*6;
  for(let x=0;x<w;x++,k+=4){
   let nx=x*invW,a=x*invH,s=a*920,t=bt-.35*s;
   let i1=s/260|0,j1=t/80|0,u1=s/260-i1,v1=t/80-j1,k1=(j1*256+i1)&65535;
   if(u1<0){i1--;u1++}if(v1<0){j1--;v1++}k1=(j1*256+i1)&65535;
   u1*=u1*(3-2*u1);v1*=v1*(3-2*v1);
   let n1=(table[k1]*(1-u1)+table[k1+1&65535]*u1)*(1-v1)+(table[k1+256&65535]*(1-u1)+table[k1+257&65535]*u1)*v1;
   t+=6*n1+3*sin(t*.045+s*.007);
   ws=(Math.imul(1664525,ws)+1013904223)>>>0;
   let grain=8*fastNoise(s*.01,t*.1)+5*fastNoise(s*.0416667,t*.8333333)+6*fastNoise(s*.1666667,t)+ws*INV32*6-3+12*fastNoise(s*.0041667,t*.0111111);
   let lx=(nx-.36)*aspect,ex=(nx-.5)*.8;
   let lraw=1.1-1.35*sqrt(lx*lx+dyL);
   let light=lraw<0?0:lraw>1?1:lraw;
   let eraw=sqrt(ex*ex+dyE)-.35;
   let edge=eraw<0?0:eraw>1?64:eraw*64;
   let braw=edgeB-(.62-nx)*.68;
   let bshade=braw<0?0:braw>1?1:braw;
   let shade=grain-edge+33*light-57*bshade*bshade;
   d[k]=224+shade;d[k+1]=184+shade+6*light;d[k+2]=148+shade+12*light;d[k+3]=255;
  }
 }
 c.putImageData(im,0,0)
}
function darkWood(l){
 let {el,c}=l,w=el.width,h=el.height,im=pixels(c,w,h),d=im.data;
 let invW=1/w,invH=1/h,aspect=w<h?w*invH:1,ws=(seed^0x2c1b3c6d)>>>0;
 for(let y=0,k=0;y<h;y++){
  let ny=y*invH,bt=ny*920,ry=(ny-.46)*1.35,ry2=ry*ry,cy=(ny-.44)*1.65,cy2=cy*cy;
  let rmy=ny-.28,rmy2=rmy*rmy,vy=(ny-.5)*.9,vy2=vy*vy;
  for(let x=0;x<w;x++,k+=4){
   let nx=x*invW,a=x*invH,s=a*920,t=bt-.22*s;
   ws=(Math.imul(1664525,ws)+1013904223)>>>0;
   let grain=3.5*fastNoise(s*.0083333,t*.0714286)+2.5*fastNoise(s*.0357143,t*.4166667)+3*fastNoise(s*.0045455,t*.0090909)+ws*INV32*2-1;
   let rx=(nx-.5)*aspect*1.65,graw=1-sqrt(rx*rx+ry2)*1.05;
   let glow=graw<0?0:graw>1?1:graw*graw;
   let cx=(nx-.48)*aspect*2.1,craw=1-sqrt(cx*cx+cy2);
   let cyan=craw<0?0:craw>1?1:craw*craw;
   let rmx=(nx-.38)*aspect,rraw=1-1.6*sqrt(rmx*rmx+rmy2);
   let rim=rraw<0?0:rraw>1?1:rraw;
   let vx=(nx-.5)*.92,vraw=sqrt(vx*vx+vy2)-.3;
   let vig=vraw<0?0:vraw>1?28:vraw*28;
   let lift=glow*14+rim*6+grain-vig;
   d[k]=20+lift+cyan*6;
   d[k+1]=25+lift*1.12+cyan*26;
   d[k+2]=40+lift*1.28+cyan*34+glow*10;
   d[k+3]=255;
  }
 }
 c.putImageData(im,0,0)
}
function grad(g,a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
const lin=(c,x,y,u,v,...a)=>grad(c.createLinearGradient(x,y,u,v),a);
const radial=(c,x,y,r,...a)=>grad(c.createRadialGradient(x,y,0,x,y,r),a);
function paint(c,f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function path(c,p){
 c.beginPath();
 for(let i=0;i<p.length;){let a=p[i++];if(a==='M')c.moveTo(p[i++],p[i++]);else if(a==='C')c.bezierCurveTo(p[i++],p[i++],p[i++],p[i++],p[i++],p[i++]);else if(a==='Q')c.quadraticCurveTo(p[i++],p[i++],p[i++],p[i++]);else if(a==='Z')c.closePath();else if(i===1)c.moveTo(a,p[i++]);else c.lineTo(a,p[i++])}
}
function shape(c,p,f,s,w){path(c,p);paint(c,f,s,w)}
function oval(c,x,y,a,b,f,s,w,t=0){
 if(!mini&&c.ellipse){
  c.beginPath();c.ellipse(x,y,abs(a),abs(b),t,0,TAU);paint(c,f,s,w);return
 }
 c.save();c.translate(x,y);c.rotate(t);c.scale(a,b);c.beginPath();c.arc(0,0,1,0,TAU);c.restore();paint(c,f,s,w)
}
function rect(c,x,y,w,h,r,f,s,l){shape(c,[x+r,y,x+w-r,y,'Q',x+w,y,x+w,y+r,x+w,y+h-r,'Q',x+w,y+h,x+w-r,y+h,x+r,y+h,'Q',x,y+h,x,y+h-r,x,y+r,'Q',x,y,x+r,y,'Z'],f,s,l)}
function local(c,x,y,t,fn){c.save();c.translate(x,y);c.rotate(t);fn();c.restore()}
function shadow(c,blur=12,y=10,x=4,color='rgba(46,19,7,.52)'){c.shadowBlur=blur*D;c.shadowOffsetX=x*D;c.shadowOffsetY=y*D;c.shadowColor=color}
function clearSh(c){c.shadowColor='transparent';c.shadowBlur=c.shadowOffsetX=c.shadowOffsetY=0}
function roughen(l,intensity,coarse=1,skipPut=false){
 let {el,c,scale}=l,w=el.width,im=c.getImageData(0,0,w,w),d=im.data;
 if(!intensity)return d;
 let invScale=1/scale,rs=(seed^0x9e3779b9)>>>0;
 if(surfaceKernel&&w===S*scale&&
    ((scale===2&&coarse===1&&!skipPut)||(scale===1&&coarse===.75&&skipPut))){
  return surfaceKernel.grain(c,d,rs,intensity,scale===2)
 }
 let ux=new Uint8Array(w);
 let half=-.5*intensity,rMul=intensity*INV32,cMul=intensity*coarse;
 for(let x=0;x<w;x++)ux[x]=(x*invScale|0)&255;
 if(coarse===1){
  for(let y=0,k=0;y<w;y++){
   let rowV=((y*invScale|0)&255)<<8;
   for(let x=0;x<w;x++,k+=4){
    if(!d[k+3])continue;
    rs=(Math.imul(1664525,rs)+1013904223)>>>0;
    let n=half+rs*rMul+intensity*roughSum[rowV|ux[x]];
    d[k]+=n;d[k+1]+=n;d[k+2]+=n*.94
   }
  }
 }else{
  for(let y=0,k=0;y<w;y++){
   let rowV=((y*invScale|0)&255)<<8;
   for(let x=0;x<w;x++,k+=4){
    if(!d[k+3])continue;
    rs=(Math.imul(1664525,rs)+1013904223)>>>0;
    let idx=rowV|ux[x];
    let n=half+rs*rMul+intensity*roughFine[idx]+cMul*roughCoarse[idx];
    d[k]+=n;d[k+1]+=n;d[k+2]+=n*.94
   }
  }
 }
 if(!skipPut)c.putImageData(im,0,0);
 return d
}
function shine(c,x,y,rx,ry,alpha=1,t=-.4){
 local(c,x,y,t,()=>{c.globalAlpha*=alpha;c.scale(rx,ry);oval(c,0,0,1,1,radial(c,0,0,1,'#ffffffed','#ffffff60','#ffffff00'))})
}
function chip(c,x,y,r,col){
 let p=[],n=4+floor(rand()*3);
 for(let i=0;i<n;i++){let a=TAU*i/n+.17,r1=r*range(.55,1.13);p.push(x+r1*cos(a),y+r1*sin(a))}
 shape(c,p,col,'#5c391331',.55);shape(c,p.slice(-4),'','#fff9e999',r*.2)
}
function crystals(c){
 c.save();shadow(c,2,1.7,.9);
 for(let i=0;i<480;i++){
  let x=range(56,374),v=(x-216)/160,y=range(298,373)-v*v*62-16*v;
  chip(c,x,y,range(1.25,6.5),rand()<.055?pick(['#c99327','#ffe38c']):pick(['#fffffa','#efefed','#ced3d4','#f9fafc','#dad6ce']))
 }c.restore()
}
// Edges have independent contours. Precomputed 4×101 LUT avoids per-frame trig.
const _edgeX=new Float32Array(404),_edgeY=new Float32Array(404);
(function(){
 for(let k=0;k<4;k++){
  const base=k*101;
  for(let i=0;i<=100;i++){
   let t=i*.01,u=sin(t*Math.PI),n=2.8*sin(14*t+k)+1.8*sin(24*t+5*k)+.6*sin(47*t);
   if(k===0){_edgeX[base+i]=23+386*t;_edgeY[base+i]=29-10*t+u*(16+6*sin(t*5))+n*u}
   else if(k===1){_edgeX[base+i]=409-8*t-u*(18+9*sin(t*8)+7*sin(t*15))+n*u;_edgeY[base+i]=19+377*t}
   else if(k===2){_edgeX[base+i]=401-367*t;_edgeY[base+i]=396+14*t-u*(8+3*cos(t*9))+n*u}
   else{_edgeX[base+i]=34-11*t+u*(13+8*sin(t*9)+5*sin(t*16))+n*u;_edgeY[base+i]=410-381*t}
  }
 }
})();
function edge(k,t){
 const kk=k===0?0:k===1?101:k===2?202:303;
 const f=(t<0?0:t>1?1:t)*100,i=Math.round(f);
 return [_edgeX[kk+i],_edgeY[kk+i]]
}
function trace(c,offset=0,k0=0,k1=4,steps){
 const n=steps||((typeof mini!=='undefined'&&mini)?14:100),z=offset/190;
 c.beginPath();
 for(let k=k0;k<k1;k++){
  const base=k*101;
  for(let i=0;i<=n;i++){
   const idx=base+Math.round(i*100/n);
   let x=_edgeX[idx],y=_edgeY[idx];
   if(z){x+=(216-x)*z;y+=(216-y)*z}
   if(k===k0&&!i)c.moveTo(x,y);else c.lineTo(x,y)
  }
 }
 if(k1-k0===4)c.closePath()
}
function fold(c,x,y,t,len,w,opacity){
 local(c,x,y,t,()=>{
 c.globalAlpha*=opacity;
 let m=range(-w*1.7,w*1.7),p=[0,0,'Q',len*.32,m-w,len,0,'Q',len*.33,m+w,0,0];
 shape(c,p,lin(c,0,0,len,0,'#fffef814','#fffdfcea','#ffffff54','#ffffff00'));
 shape(c,[0,0,'Q',len*.36,m-w,len,0,'Q',len*.4,m-w*.25,0,0],lin(c,0,0,len,0,'#643b2010','#765f4e60','#46362200'))
 })
}
const pouchCache=new Map();
function renderPouch(back,front){
 let c=back.c;
 c.save();trace(c,0,0,4,100);shadow(c,15,23,21,'rgba(97,45,15,.49)');paint(c,'#fff8f0a1');clearSh(c);
 c.clip();c.fillStyle=lin(c,32,90,380,366,'#fffef58f','#e1cfc03b','#ffffff68','#bfad9a4b');c.fillRect(0,0,S,S);
 for(let k=0;k<4;k++){
  for(let i=0;i<20;i++){
   let [x,y]=edge(k,rand());fold(c,x,y,Math.atan2(216-y,216-x)+range(-.8,.8),range(28,117),range(3,23),range(.15,.61))
  }
 }
 c.restore();
 c=front.c;c.save();trace(c,0,0,4,100);c.clip();
 c.fillStyle=lin(c,100,53,355,359,'#ffffff39','#ffffff0b','#ffffff04','#f3e5d816');c.fillRect(0,0,S,S);
 for(let k=0;k<4;k++){
  let [x,y]=edge(k,0),a=Math.atan2(216-y,216-x);
  for(let i=0;i<22;i++)fold(c,x+range(-13,13),y+range(-12,12),a+range(-.72,.72),range(52,184),range(2,14),range(.19,.61));
  for(let i=0;i<26;i++){
   let [u,v]=edge(k,rand());fold(c,u,v,a+range(-.75,.75),range(20,98),range(2,11),range(.18,.7))
  }
  for(let i=0;i<4;i++)fold(c,x,y,a+range(-.23,.23),range(110,267),range(1,7),range(.11,.44));
 }
 for(let k=0;k<4;k++){
 let top=k===0;
 for(let [off,col,w] of [[6,'#5042363c',16],[5,'#fff9f1b0',11],[6,'#847e7c61',1],[top?12:4,'#ffffffa8',top?17:3],[top?21:9,'#5f555452',2],[top?23:10,'#ffffffe0',1.3],[2,'#ffffffff',2]]){
 trace(c,off,k,k+1,100);paint(c,null,col,w)}
 for(let i=1;i<126;i++){
  let [x,y]=edge(k,i/126),h=top?.091:.029;
  x+=(216-x)*h;y+=(216-y)*h;
  oval(c,x,y,top?.94:.64,.63,'#796e6485')
 }}
 // Soft studio specular gloss ribbons & delicate inner Fresnel rim highlights.
 local(c,128,118,-.62,()=>{shape(c,[-150,-28,'Q',0,-18,155,-26,155,-4,'Q',0,10,-150,-6,'Z'],lin(c,0,-28,0,6,'#ffffff00','#ffffff2a','#ffffff0c','#ffffff00'))});
 local(c,308,292,-.58,()=>{shape(c,[-135,-16,'Q',0,-8,140,-18,140,8,'Q',0,16,-135,4,'Z'],lin(c,0,-18,0,12,'#ffffff00','#e8f7ff1e','#ffffff08','#ffffff00'))});
 trace(c,16,0,4,100);paint(c,null,'#ddf2ff28',9);
 trace(c,11,0,4,100);paint(c,null,'#ffffff52',4.2);
 c.restore();trace(c,0,0,4,100);paint(c,null,'#fffefaec',2.5);trace(c,3,0,4,100);paint(c,null,'#ffffff8c',1.1);
 for(let k=0;k<4;k++){
 for(let i=0;i<29;i++){
 let [x,y]=edge(k,rand()),q=range(.02,.17);
 shine(c,x+(216-x)*q,y+(216-y)*q,range(7,30),range(2,6),range(.22,.83),Math.atan2(216-y,216-x)+range(-.4,.4))
 }
 }
 if(D>1&&c.filter!==undefined){
 let copy=layer(D);copy.c.drawImage(front.el,0,0,S,S);
 c.clearRect(0,0,S,S);c.filter='blur(1.35px)';c.drawImage(copy.el,0,0,S,S);c.filter='none';
 if(copy.el.dispose)copy.el.dispose()
 }
}
function pouch(back,front){
 const sc=back.scale||1,key=Math.round(sc*100);
 if(typeof makeCanvas==='function'){
  let cached=pouchCache.get(key);
  if(!cached){
   const prevSeed=seed;seed=202509;
   const bBuf=layer(sc),fBuf=layer(sc);
   renderPouch(bBuf,fBuf);
   seed=prevSeed;
   cached={back:bBuf,front:fBuf};
   pouchCache.set(key,cached)
  }
  back.c.save();back.c.setTransform(1,0,0,1,0,0);back.c.drawImage(cached.back.el,0,0);back.c.restore();
  front.c.save();front.c.setTransform(1,0,0,1,0,0);front.c.drawImage(cached.front.el,0,0);front.c.restore();
  return
 }
 renderPouch(back,front)
}
function drawSealThread(c,style){
 if(!style||style==='none')return;
 const palettes={
  'red-white':['#b83a28','#fff7e8'],
  caramel:['#a46a35','#d8a878'],
  pink:['#e88ca5','#ffd4df'],
  mint:['#4fb39b','#c4f2e6'],
  gold:['#c9972c','#ffe99f']
 };
 const pal=palettes[style];if(!pal)return;
 const pt=t=>{let [x,y]=edge(0,t),z=12/190;return [x+(216-x)*z,y+(216-y)*z]};
 const steps=32,t0=.03,t1=.97;
 c.save();c.lineCap='round';c.lineJoin='round';
 // Soft shadow resting on the crimp below the stitched thread.
 c.beginPath();
 for(let i=0;i<=steps;i++){let [x,y]=pt(t0+(t1-t0)*i/steps);if(!i)c.moveTo(x,y+1.4);else c.lineTo(x,y+1.4)}
 paint(c,null,'rgba(36,20,10,.28)',style==='red-white'?4.2:3.6);
 if(style==='red-white'){
  for(let i=0;i<steps;i++){
   let [x0,y0]=pt(t0+(t1-t0)*i/steps),[x1,y1]=pt(t0+(t1-t0)*(i+1)/steps);
   let mx=(x0+x1)*.5,my=(y0+y1)*.5,dx=x1-x0,dy=y1-y0,nx=-dy*.22,ny=dx*.22;
   c.beginPath();c.moveTo(x0-nx,y0-ny);c.lineTo(x1+nx,y1+ny);
   paint(c,null,pal[i&1],3.4);
   c.beginPath();c.moveTo(mx-nx*.35,my-ny*.35-.4);c.lineTo(x1+nx*.2,y1+ny*.2-.4);
   paint(c,null,i&1?'rgba(255,255,255,.42)':'rgba(255,214,200,.28)',.9)
  }
 }else{
  c.beginPath();
  for(let i=0;i<=steps;i++){let [x,y]=pt(t0+(t1-t0)*i/steps);if(!i)c.moveTo(x,y);else c.lineTo(x,y)}
  paint(c,null,pal[0],3.2);
  for(let i=0;i<steps;i++){
   let [x0,y0]=pt(t0+(t1-t0)*(i+.12)/steps),[x1,y1]=pt(t0+(t1-t0)*(i+.72)/steps);
   c.beginPath();c.moveTo(x0,y0-.9);c.lineTo(x1,y1+.7);
   paint(c,null,pal[1],style==='gold'?1.4:1.25)
  }
 }
 for(let end of [t0,t1]){let [x,y]=pt(end);oval(c,x,y,2.2,2.2,pal[0],pal[1],.7)}
 c.restore()
}
function printLabel(c,item,id){
 if(id===26||(typeof noPouch!=='undefined'&&noPouch.has(id)))return;
 let light=[1,4,12,14,17,23,24,28,34,37].includes(id)||(typeof extraMeta!=='undefined'&&!!(extraMeta[id]&&extraMeta[id].lightLabel));
 let col=id===35?'#3a2328':id===39?'#154f62':light?'#fff2dc':'#2b211c';
 let y=({0:262,29:311,30:157,34:248,35:318,37:300,39:266})[id]??242;
 local(c,212,y,id===1?.069:-.087,()=>{
 c.textAlign='center';c.fillStyle=col;c.globalAlpha=.9;c.font='900 30px "Songti SC", serif';
 let name=item[1],w=name.length*32;
 for(let j=0;j<name.length;j++)c.fillText(name[j],32*(j-(name.length-1)*.5),0);
 c.font='bold 8px sans-serif';let en=item[2].split('').join(' ');c.fillText(en,0,17);
 local(c,w/2+11,-12,-.11,()=>{let red=light?'#f8d3b1':'#a73421';rect(c,-8,-15,16,30,2,null,red,1.5);c.fillStyle=red;c.font='bold 12px "Songti SC", serif';c.fillText(item[3][0],0,-2);c.fillText(item[3][1],0,11)})
 })
}
