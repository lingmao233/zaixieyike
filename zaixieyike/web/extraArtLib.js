// Shared registry and 30-template 2.5D procedural renderer for extra squishies (ids 42..199 + custom DIY >= 200).
const BUILTIN_COUNT = 200;
const extraMeta = Object.create(null);

function seriesIds(k){
 return Object.keys(extraMeta).map(Number).filter(id=>extraMeta[id].series===k).sort((a,b)=>a-b);
}

const CATALOG_SERIES = [
 { key: 'crispy', label: '脆皮', ids: () => [0,1,2,3,4,5] },
 { key: 'creamy', label: '奶糯', ids: () => [6,7,8,9,10,11] },
 { key: 'fruity', label: '果香', ids: () => [12,13,14,15,16,17] },
 { key: 'mix', label: '混搭', ids: () => [18,19,20,21,22,23] },
 { key: 'all', label: '全部', ids: () => Array.from({ length: items.length }, (_, i) => i) },
 { key: 'second', label: '第二弹', ids: () => [...wave2Order] },
 { key: 'japanese', label: '日料和果子', ids: () => seriesIds('japanese') },
 { key: 'icecream', label: '雪糕冰棒', ids: () => seriesIds('icecream') },
 { key: 'snacks', label: '零食饼干', ids: () => seriesIds('snacks') },
 { key: 'treasure', label: '奇幻宝石', ids: () => seriesIds('treasure') },
 { key: 'bakery', label: '甜品烘焙', ids: () => seriesIds('bakery') },
 { key: 'drinks', label: '茶饮冰品', ids: () => seriesIds('drinks') },
 { key: 'street', label: '夜市小吃', ids: () => seriesIds('street') },
 { key: 'fruits', label: '鲜果冻脆', ids: () => seriesIds('fruits') },
 { key: 'cute', label: '萌物手作', ids: () => seriesIds('cute') },
 { key: 'fantasy', label: '梦幻夜光', ids: () => seriesIds('fantasy') },
 { key: 'diy', label: '我的DIY', ids: () => seriesIds('diy') }
];

function getSeriesForItem(id){
 for(let s of CATALOG_SERIES){
  if(s.key==='all')continue;
  if(s.ids().includes(id))return s;
 }
 return CATALOG_SERIES.find(s => s.key === 'all') || CATALOG_SERIES[0];
}

function registerExtraItems(list){
 if(!Array.isArray(list))return;
 for(let s of list){
  items[s.id]=[s.name,s.bagTitle||s.name,s.bagSubtitle||'SQUISHY',s.bagStamp||s.tag,s.prompt||'按压捏开试试',s.fill||'ffd170'];
  recipes[s.id]={mode:s.mode,hit:s.hit,rub:s.rub,delay:s.delay||165,radius:s.radius||48,memory:s.memory??.38,flex:s.flex??.68,flow:s.flow??.65,tip:s.tip||s.prompt};
  extraMeta[s.id]=s;
  wave2Tags[s.id]=s.tag;
  if(s.noPouch)noPouch.add(s.id);else noPouch.delete(s.id);
  if(s.unbaggable)unbaggable.add(s.id);else unbaggable.delete(s.id);
  if(s.dark)darkItems.add(s.id);else darkItems.delete(s.id);
 }
}

function diyHex(raw,fallback='f2c98e'){
 const m=String(raw||'').trim().replace(/^#/,'');
 return /^[0-9a-fA-F]{6}$/.test(m)?m.toLowerCase():fallback;
}
function diyShift(hex,amt){
 const h=diyHex(hex),r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
 const t=amt>=0?255:0,f=abs(amt);
 const c=v=>clamp(Math.round(v+(t-v)*f),0,255).toString(16).padStart(2,'0');
 return '#'+c(r)+c(g)+c(b);
}
function diyLuma(hex){
 const h=diyHex(hex);
 return (parseInt(h.slice(0,2),16)*299+parseInt(h.slice(2,4),16)*587+parseInt(h.slice(4,6),16)*114)/1000;
}
function customShapeSpec(shapeKey){
 const map={
  round:['daifuku','custom-round'],
  brick:['layeredBrick','custom-brick'],
  donut:['tartBowl','custom-donut'],
  heart:['ribbonBow','custom-heart'],
  bear:['cuteFace','bear'],
  crystal:['crystalCluster','custom-crystal']
 };
 return map[shapeKey]||map.round;
}
function customShellSpec(shellStyle){
 if(shellStyle==='sugar')return {mode:'egg',hit:'crystal',rub:'sparkle',tag:'糖衣',delay:145,texture:5};
 if(shellStyle==='cookie')return {mode:'chicken',hit:'crisp',rub:'crumb',tag:'脆皮',delay:165,texture:17};
 return {mode:'egg',hit:'wax',rub:'slime',tag:'爆浆',delay:160,texture:10};
}
function registerCustomSlime(cfg={}){
 const id=(typeof cfg.id==='number'&&cfg.id>=BUILTIN_COUNT)?Math.floor(cfg.id):max(BUILTIN_COUNT,items.length);
 const name=(String(cfg.name||'我的史莱姆').trim()||'我的史莱姆').slice(0,10);
 const shapeKey=cfg.shapeKey||'round';
 const shellStyle=cfg.shellStyle||'wax';
 const [shape,decor]=customShapeSpec(shapeKey);
 const sh=customShellSpec(shellStyle);
 const sHex=diyHex(cfg.shellHex,'f2c98e');
 const fHex=diyHex(cfg.fillHex,'ff8db0');
 const f2Hex=cfg.fillHex2?diyHex(cfg.fillHex2,''):'';
 const vis=[0,1,2].includes(Number(cfg.viscosity))?Number(cfg.viscosity):1;
 const bagged=!!cfg.bagged;
 const dark=!!cfg.dark;
 const sparkles=!!cfg.sparkles;
 const prompt=shellStyle==='sugar'?'轻轻敲裂脆糖壳':shellStyle==='cookie'?'捏碎酥脆饼皮':'按开脆壳挤出内芯';
 const tip=f2Hex?'双指揉开双色混馅':'慢慢拉开丝滑内芯';
 const spec={
  id,series:'diy',name,bagTitle:name,bagSubtitle:'CUSTOM DIY',bagStamp:sh.tag,tag:sh.tag,
  prompt,tip,fill:fHex,fill2:f2Hex,shellHex:sHex,shapeKey,shellStyle,viscosity:vis,
  bagged,thread:cfg.thread||'none',bubbles:[0,1,2].includes(Number(cfg.bubbles))?Number(cfg.bubbles):0,
  mode:sh.mode,hit:sh.hit,rub:sh.rub,delay:sh.delay,radius:52,
  memory:vis===2?.52:vis===0?.24:.38,flex:vis===2?.82:vis===0?.58:.72,flow:vis===2?.42:vis===0?1.25:.88,
  noPouch:!bagged,unbaggable:false,dark,lightLabel:diyLuma(sHex)<142,marble:false,sparkles,
  shape,decor,
  colors:[diyShift(sHex,.34),'#'+sHex,diyShift(sHex,-.34),f2Hex?'#'+f2Hex:diyShift(sHex,-.48)],
  innerColors:[diyShift(fHex,.3),'#'+fHex,f2Hex?'#'+f2Hex:diyShift(fHex,-.32)],
  zoneStyle:'center',zoneCount:1,texture:sh.texture
 };
 registerExtraItems([spec]);
 return id;
}

function extraSparkle(c,x,y,r,col='#ffffffea'){
 local(c,x,y,0,()=>{
  shape(c,[0,-r,'Q',r*.16,-r*.16,r,0,'Q',r*.16,r*.16,0,r,'Q',-r*.16,r*.16,-r,0,'Q',-r*.16,-r*.16,0,-r,'Z'],col);
 });
}

function extraIceCube(c,x,y,w,h,a,tint='#bceeff'){
 local(c,x,y,a,()=>{
  shadow(c,5,5,2,'rgba(22,68,96,.3)');
  let p=[-w*.82,-h*.66,w*.22,-h,w,-h*.38,w*.78,h*.76,-w*.22,h,-w*.96,h*.36,'Z'];
  shape(c,p,lin(c,-w,-h,w,h,'#f7feffee',tint+'cc','#6bc0e0b8'),'#ffffffee',1.2);clearSh(c);
  shape(c,[-w*.82,-h*.66,w*.22,-h,w*.08,-h*.04,-w*.88,h*.12,'Z'],'#ffffff6e');
  shape(c,[-w*.48,-h*.46,w*.12,-h*.66],null,'#ffffffff',2);
 });
}

function extraBlossom(c,x,y,r,col='#ffb6d1',core='#fff2a8',a=0){
 local(c,x,y,a,()=>{
  for(let i=0;i<5;i++){
   local(c,0,0,i*TAU/5,()=>{
    shape(c,[0,0,'C',-r*.55,-r*.35,-r*.52,-r*1.02,0,-r*.92,'C',r*.52,-r*1.02,r*.55,-r*.35,0,0,'Z'],lin(c,0,0,0,-r,col,'#fff2f7'));
   });
  }
  oval(c,0,0,r*.24,r*.24,core);
 });
}

// Reusable micro-detail helpers (strictly zero harsh white outer halos)
function extraDewDrops(c,x,y,r,n=8){
 for(let i=0;i<n;i++){
  let a=range(0,TAU),d=r*sqrt(rand())*.84,dr=range(1.6,3.4);
  let dx=x+cos(a)*d,dy=y+sin(a)*d;
  oval(c,dx+.7,dy+.9,dr,dr*1.06,'rgba(22,42,58,.14)');
  oval(c,dx,dy,dr,dr*1.06,'rgba(255,255,255,.26)','rgba(255,255,255,.52)',.55);
  oval(c,dx-dr*.3,dy-dr*.3,dr*.34,dr*.28,'rgba(255,255,255,.88)');
 }
}
function extraSprinkles(c,x,y,r,n=18,cols=['#ff7aa2','#ffd84d','#72e3f2','#a98eff','#ffffff']){
 for(let i=0;i<n;i++){
  let a=range(0,TAU),d=r*sqrt(rand())*.82,px=x+cos(a)*d,py=y+sin(a)*d,rot=range(0,TAU);
  local(c,px,py,rot,()=>{
   shadow(c,1.6,1.6,.5,'rgba(32,16,8,.22)');
   rect(c,-5.2,-2.2,10.4,4.4,2.2,pick(cols));clearSh(c);
  });
 }
}
function extraCrumbTexture(c,x,y,r,n=90,cols=['#8c521c','#d99848','#ffeab8']){
 for(let i=0;i<n;i++){
  let a=range(0,TAU),d=r*sqrt(rand());
  oval(c,x+cos(a)*d,y+sin(a)*d,range(.7,2.4),range(.6,1.8),pick(cols),null,0,range(0,TAU));
 }
}
function extraGlazeDrip(c,p,col,hi='rgba(255,255,255,.46)',w=16){
 c.save();c.lineCap='round';c.lineJoin='round';
 c.translate(2,3);shape(c,p,null,'rgba(44,18,6,.26)',w+1.5);c.translate(-2,-3);
 shape(c,p,null,col,w);
 c.translate(-1.2,-1.6);shape(c,p,null,hi,max(2,w*.24));
 c.restore();
}
function extraFacetHighlight(c,p,alpha=.26){
 shape(c,p,'rgba(255,255,255,'+alpha+')');
}
function extraRimAO(c,x,y,rx,ry,alpha=.16){
 oval(c,x,y,rx,ry,null,'rgba(28,14,8,'+alpha+')',2.2);
}

function drawExtraFood(c,b,id){
 const s=extraMeta[id];
 if(!s)return 10;
 const cols=s.colors||['#fff0c4','#eab35a','#9e5d18','#592b08'];
 const c0=cols[0],c1=cols[1]||c0,c2=cols[2]||c1,c3=cols[3]||c2;
 const d=s.decor||'';

 switch(s.shape){
 case 'pudding':{
  shadow(c,18,16,5,'rgba(56,28,8,.46)');
  oval(c,216,304,142,46,radial(c,192,294,148,'#fffdf8','#e8dfd2','#baa895'));clearSh(c);
  let body=[102,292,'C',106,214,124,138,154,118,'C',184,102,248,102,278,118,'C',308,138,326,214,330,292,'Q',216,338,102,292,'Z'];
  shape(c,body,radial(c,182,168,180,c0,c1,c2));
  let cap=[132,148,'C',144,108,288,108,300,148,'C',284,162,276,204,264,196,'C',250,186,246,162,232,166,'C',216,172,216,222,198,214,'C',184,208,182,162,168,168,'C',154,174,146,162,132,148,'Z'];
  shape(c,cap,radial(c,186,126,118,'#a34a12',c3,'#301003'));
  shine(c,180,128,44,12,.72,-.18);shine(c,148,228,16,52,.32,-.12);
  shine(c,268,164,9,18,.5,.1);
  extraRimAO(c,216,304,142,46,.14);
  extraDewDrops(c,216,246,84,5);
  break;
 }
 case 'daifuku':{
  if(d==='custom-round'){
   if(s.dark)oval(c,216,218,162,152,radial(c,216,218,162,c0+'44',c1+'28','#00000000'));
   shadow(c,18,16,5,'rgba(36,20,12,.38)');
   oval(c,216,218,142,130,radial(c,172,162,196,c0,c1,c2));clearSh(c);
   c.save();oval(c,216,218,142,130);c.clip();
   if(s.shellStyle==='cookie'){
    for(let i=0;i<110;i++)oval(c,range(92,340),range(102,334),range(2.2,6.4),range(1.6,4.8),pick([c0+'55',c2+'66',c3+'44']),null,0,range(0,TAU));
    dust(c,216,218,128,150,[c0,c2,'#5c311088'],2.3);
   }else if(s.shellStyle==='sugar'){
    shine(c,168,154,56,22,.56,-.48);
    shine(c,268,268,36,14,.22,-.52);
    shape(c,[114,228,'Q',172,334,306,274],null,'rgba(255,255,255,.16)',7);
   }else{
    for(let i=0;i<240;i++)oval(c,range(84,348),range(96,340),range(.6,1.8),range(.6,1.8),pick([c0+'28',c2+'24']));
    shine(c,166,158,52,24,.34,-.44);
   }
   if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(118,314),range(122,310),range(4,10),'#ffffffd8');
   c.restore();
  }else if(d==='powder-sugar'){
   ball(c,216,218,140,128,[c0,c1,c2,'#6e3b10'],.22);
   // Cracked golden choux crown with piped cream peeking out
   shape(c,[138,176,'Q',180,142,216,158,'Q',252,138,292,182,'Q',248,212,216,204,'Q',178,218,138,176,'Z'],radial(c,206,176,82,'#fffef8','#fff2cb','#e0c796'));
   dust(c,216,192,126,240,['#fffef8','#ffffffcc','#f5e6c8'],3.6);
   for(let i=0;i<36;i++)oval(c,range(118,314),range(138,266),range(4,12),range(2,5),'#ffffff42',null,0,range(0,TAU));
  }else{
   // Plump mochi daifuku with peekaboo strawberry heart cut
   ball(c,216,220,144,132,[c0,c1,c2],.32);
   dust(c,216,218,128,110,['#fffefe','#ffffff99'],3);
   let heart=[216,172,'C',194,136,142,162,158,214,'C',168,248,200,270,216,284,'C',232,270,264,248,274,214,'C',290,162,238,136,216,172,'Z'];
   shape(c,heart,radial(c,196,196,86,'#ff9eb0',c3,'#9e182e'));
   oval(c,216,218,18,22,'#ffd8d8bb');
   shape(c,[216,172,'C',194,136,142,162,158,214,'C',168,248,200,270,216,284,'C',232,270,264,248,274,214,'C',290,162,238,136,216,172,'Z'],null,'#fff8faee',5);
   shine(c,184,186,16,9,.75,-.5);
  }
  break;
 }
 case 'lavacake':{
  shadow(c,18,16,5,'rgba(32,42,20,.46)');
  oval(c,216,262,138,76,radial(c,206,256,142,c1,c2,'#1e3015'));clearSh(c);
  rect(c,86,164,260,104,36,lin(c,86,216,346,216,c2,c1,c0,c1,c2));
  oval(c,216,168,130,68,radial(c,196,154,138,c0,c1,c2));
  // Glossy overflowing matcha molten lava pool
  let lava=[168,156,'C',180,130,252,130,264,156,'C',278,186,254,234,240,268,'C',232,286,218,284,216,248,'C',214,224,200,208,188,222,'C',174,238,158,184,168,156,'Z'];
  shape(c,lava,radial(c,206,162,88,'#eaffb0',c3,'#2a6e22'));
  shine(c,198,156,28,11,.78,-.2);shine(c,230,224,6,18,.6,.1);
  dust(c,216,176,120,140,['#3f7826','#d9f2a8','#fffdf2'],2.2);
  break;
 }
 case 'layeredBrick':{
  if(d==='custom-brick'){
   if(s.dark)oval(c,216,218,166,154,radial(c,216,218,166,c0+'44',c1+'28','#00000000'));
   local(c,216,216,-.06,()=>{
    shadow(c,16,15,5,'rgba(36,20,12,.4)');
    rect(c,-126,-116,252,232,28,lin(c,-126,-116,126,116,c0,c1,c2));clearSh(c);
    c.save();rect(c,-126,-116,252,232,28,'#00000000');c.clip();
    // Soft sculpted pillow bevel shading (zero harsh white stroke)
    c.fillStyle=radial(c,-56,-56,192,'rgba(255,248,232,.18)','rgba(255,255,255,0)','rgba(28,14,8,.22)');
    c.fillRect(-130,-120,260,240);
    if(s.shellStyle==='cookie'){
     dust(c,0,0,126,180,[c0,c2,'#5c311088'],2.6);
     for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)rect(c,i*46-14,j*42-12,28,24,6,'rgba(0,0,0,.08)','rgba(255,245,220,.14)',1.2);
    }else if(s.shellStyle==='sugar'){
     shine(c,-52,-54,68,24,.5,-.32);
     shape(c,[-110,58,'Q',0,96,110,48],null,'rgba(255,255,255,.16)',8);
    }else{
     shine(c,-48,-52,60,22,.32,-.32);
    }
    if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(-96,96),range(-88,88),range(4,10),'#ffffffd8');
    c.restore();
   });
  }else if(d==='ocean-brick'){
   local(c,216,216,-.08,()=>{
    shadow(c,16,15,5,'rgba(16,58,76,.42)');
    rect(c,-126,-118,252,236,24,lin(c,-126,-118,126,118,c0,c1,c2));clearSh(c);
    c.save();rect(c,-124,-116,248,232,22,'#00000000');c.clip();
    for(let i=0;i<5;i++)shape(c,[-134,-50+i*36,'Q',0,-72+i*34,134,-42+i*38],null,i%2?'#ffffff94':'#e6ffff55',10);
    for(let i=0;i<24;i++)oval(c,range(-110,110),range(-100,100),range(2,8),range(2,8),'#ffffff55','#ffffffbb',.8);
    shine(c,-56,-56,64,22,.45,-.3);
    c.restore();
    rect(c,-126,-118,252,236,24,null,'rgba(255,255,255,.32)',1.4);
   });
  }else if(d==='milk-pillows'){
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    local(c,156+i*120,158+j*116,(i-j)*.09,()=>{
     block(c,-54,-46,108,92,20,[c0,c1,c2]);
     dust(c,0,0,46,60,['#ffffffcc','#fff5d6','#d99834'],2.2);
     shine(c,-18,-18,26,9,.5,-.3);
    });
   }
  }else if(d==='chili-tofu'){
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    local(c,156+i*120,162+j*114,(i+j-1)*.07,()=>{
     block(c,-52,-46,104,92,14,[c0,c1,c2]);
     oval(c,0,0,34,26,'#c2250b88');
     dust(c,0,0,40,28,['#ff4d1a','#63a82c','#fff0b8'],2.6);
    });
   }
  }else if(d==='sauce-wrap'){
   local(c,216,216,-.22,()=>{
    shadow(c,16,14,5,'rgba(56,22,8,.46)');
    rect(c,-146,-68,292,136,36,lin(c,-146,-68,146,68,c0,c1,c2));clearSh(c);
    c.save();rect(c,-144,-66,288,132,34,'#00000000');c.clip();
    for(let i=-3;i<=3;i++)shape(c,[i*42,-70,'Q',i*42+14,0,i*42-8,70],null,i%2?'#8c260a66':'#fff1ba55',8);
    shine(c,-40,-28,72,14,.55,-.05);
    dust(c,0,0,120,38,['#5ba62c','#ffeaa6','#cc290e'],3.2);
    c.restore();
   });
  }else{
   // tiramisu (cocoa-dust), napoleon, walnuts
   local(c,216,216,-.06,()=>{
    shadow(c,18,16,5,'rgba(44,20,8,.48)');
    rect(c,-128,-112,256,224,18,lin(c,-128,-112,128,112,c0,c1,c2));clearSh(c);
    c.save();rect(c,-126,-110,252,220,16,'#00000000');c.clip();
    for(let i=0;i<5;i++){
     let y=-72+i*42;
     c.fillStyle=i%2?(d==='cocoa-dust'?'#f7efe2':'#fff4d6'):c2;
     c.fillRect(-130,y,260,20);
    }
    if(d==='cocoa-dust'){
     c.fillStyle=radial(c,-20,-30,180,'#6e3a20','#4a2212','#291108');c.fillRect(-130,-112,260,118);
     dust(c,0,-52,118,280,['#38160a','#784326','#1e0b05'],2.6);
    }else if(d==='napoleon'){
     for(let x of [-74,0,74])ball(c,x,-68,26,30,['#ff9eb0','#e32436','#8e0d1a'],.55);
     dust(c,0,-20,120,140,['#fff8e6','#f0c16b','#a8631a'],2.6);
    }else if(d==='walnuts'){
     c.fillStyle=radial(c,-20,-30,180,c0,c1,c2);c.fillRect(-130,-112,260,224);
     for(let [wx,wy,wa] of [[-58,-48,.3],[48,-52,-.4],[0,6,.2],[-54,54,-.3],[60,48,.5]]){
      ball(c,wx,wy,26,20,['#f0cb8a','#b57933','#5c330c'],.28,wa);
      shape(c,[wx-12,wy,wx+12,wy],null,'#4a260877',2);
     }
     dust(c,0,0,124,180,['#30160b','#784326','#ffdca8'],2.2);
    }
    shine(c,-56,-56,64,16,.24,-.22);
    c.restore();
    rect(c,-128,-112,256,224,18,null,'#ffffff55',1.5);
   });
  }
  break;
 }
 case 'macaron':{
  const layers=[[-52,66,'#ff94c2','#ffdeed','#d94e88'],[48,26,'#7ce8d0','#d8fff5','#2c9e87'],[0,-38,'#c6a3ff','#f0e6ff','#784ec4']];
  for(let [ox,oy,mid,hi,sh] of layers){
   local(c,216+ox,216+oy,ox*.003,()=>{
    shadow(c,12,11,4,'rgba(52,24,48,.36)');
    oval(c,0,16,86,38,sh);clearSh(c);
    oval(c,0,4,86,38,'#fffdf7');
    for(let i=-7;i<=7;i++)oval(c,i*10.5,8+abs(i)*.4,6.2,5.5,pick([hi,mid]));
    oval(c,0,-10,86,38,radial(c,-26,-24,104,hi,mid,sh));
    shine(c,-28,-22,36,11,.68,-.22);
   });
  }
  break;
 }
 case 'swirlRoll':{
  ball(c,216,216,144,132,[c0,c1,c2],.24);
  c.save();oval(c,216,216,140,128);c.clip();
  let p=[];
  for(let i=0;i<420;i++){let a=i*.09,rr=2+i*.31;p.push(216+sin(a)*rr,216+cos(a)*rr*.92)}
  shape(c,p,null,'#4a210a',12);shape(c,p,null,'#b5692c',6);
  // Thick glossy cream cheese icing ribbons
  let icing=[102,164,'C',148,136,184,232,226,182,'C',262,144,296,216,328,176,'M',114,254,'C',166,220,236,288,314,236];
  c.lineCap='round';
  c.translate(3,5);shape(c,icing,null,'rgba(54,24,6,.36)',22);c.translate(-3,-5);
  shape(c,icing,null,'#f7f3ea',20);
  c.translate(-1.5,-1.5);shape(c,icing,null,'#ffffff',10);
  c.translate(1.5,1.5);
  dust(c,216,216,128,120,['#5c280b','#d98e3a','#fff4cf'],2.2);
  c.restore();
  break;
 }
 case 'pancakeStack':{
  for(let i=0;i<3;i++){
   let y=276-i*52;
   shadow(c,12,10,4,'rgba(64,34,12,.34)');
   oval(c,216,y+16,122-i*6,48,'#fff4d6');clearSh(c);
   rect(c,94+i*6,y-14,244-i*12,34,16,'#fff4d8');
   oval(c,216,y-14,122-i*6,48,radial(c,192,y-28,136,c0,c1,c2));
  }
  // Dripping glossy amber maple syrup
  let syr=[136,162,'C',156,126,276,126,296,162,'C',284,180,276,228,266,216,'C',256,204,246,184,230,188,'C',216,192,210,256,194,248,'C',180,242,182,184,166,186,'C',152,188,144,174,136,162,'Z'];
  shape(c,syr,radial(c,196,154,104,'#ffd16b',c3,'#6b2806'));
  shine(c,194,154,28,8,.72,-.15);
  // Melting butter pat
  local(c,216,148,.22,()=>{
   shadow(c,6,6,2,'rgba(82,42,6,.36)');
   rect(c,-28,-22,56,44,8,lin(c,-28,-22,28,22,'#fffbd6','#ffe67a','#e5b22e'));clearSh(c);
   shine(c,-8,-8,14,5,.8,-.2);
  });
  break;
 }
 case 'cheesecakeWedge':{
  shadow(c,18,16,5,'rgba(52,24,8,.46)');
  let side=[84,218,224,334,348,256,208,154,'Z'];
  shape(c,side,lin(c,92,260,342,260,c0,c1,'#c79440'));clearSh(c);
  // Blistered dark-mahogany burnt Basque top
  let top=[84,218,'C',114,134,196,94,278,118,'C',324,132,354,194,348,256,208,154,'Z'];
  shape(c,top,radial(c,206,156,158,'#9c561d',c2,c3));
  for(let i=0;i<18;i++)oval(c,range(128,312),range(118,208),range(6,18),range(4,12),'rgba(32,12,4,.26)',null,0,range(0,TAU));
  // Smooth creamy custard cut face
  shape(c,[84,218,208,154,224,334,84,274,'Z'],lin(c,154,160,154,326,'#fffde8',c0,'#e8c67a'));
  shine(c,134,234,34,10,.45,.32);
  break;
 }
 case 'croissant':{
  local(c,216,222,-.18,()=>{
   shadow(c,18,16,5,'rgba(56,24,6,.48)');
   let cr=[-156,56,'C',-148,-46,-74,-108,0,-108,'C',74,-108,148,-46,156,56,'C',118,32,68,2,0,2,'C',-68,2,-118,32,-156,56,'Z'];
   shape(c,cr,lin(c,0,-108,0,54,c0,c1,c2));clearSh(c);
   c.save();path(c,cr);c.clip();
   for(let x of [-96,-48,0,48,96]){
    oval(c,x,-42,34+abs(x===0?16:0),78,radial(c,x-10,-64,86,c0,c1,c2),'#6b310a55',2.2);
   }
   // Glossy dark chocolate dip on right half
   shape(c,[28,-118,176,-118,176,78,56,78,'Q',36,12,28,-118,'Z'],radial(c,92,-38,118,'#6e3a28',c3,'#1e0a04'));
   shine(c,94,-42,38,12,.45,.35);
   // Toasted sliced almonds
   for(let [ax,ay,aa] of [[68,-58,.4],[102,-24,-.3],[76,12,.7],[122,16,.1],[48,-24,-.6],[112,-58,.2]]){
    oval(c,ax,ay,12,6,'#f7e2b2','#b37c39',1,aa);
   }
   c.restore();
  });
  break;
 }
 case 'tartBowl':{
  if(d==='custom-donut'){
   if(s.dark)oval(c,216,218,168,160,radial(c,216,218,168,c0+'44',c1+'28','#00000000'));
   shadow(c,18,16,5,'rgba(36,20,12,.4)');
   oval(c,216,218,144,138,radial(c,172,168,196,c0,c1,c2));clearSh(c);
   c.save();c.globalCompositeOperation='destination-out';oval(c,216,218,46,44,'#fff');c.restore();
   c.save();oval(c,216,218,144,138);c.clip();
   // Subtle dual-tone glaze drizzle swirl matching inner accent
   const acc=s.fill2?'#'+s.fill2:c3;
   for(let j=-2;j<=2;j++)shape(c,[80,148+j*42,'Q',216,184+j*38,352,254+j*32],null,acc+'66',4.2);
   if(s.shellStyle==='cookie')dust(c,216,218,136,150,[c0,c2,'#5c311088'],2.4);
   else shine(c,172,150,58,18,s.shellStyle==='sugar'?.56:.34,-.48);
   if(s.sparkles)for(let i=0;i<12;i++){let a=TAU*i/12,rr=range(76,120);extraSparkle(c,216+cos(a)*rr,218+sin(a)*rr,range(4,9),'#ffffffd8')}
   c.restore();
  }else if(d==='moon-shell'){
   // Bioluminescent fluted scallop seashell cradling glowing moon pearl
   oval(c,216,222,162,148,radial(c,216,214,162,'#7ef7fa44','#b08cff30','#00000000'));
   shadow(c,14,14,4,'rgba(12,18,48,.52)');
   let shl=[82,256,'C',64,158,126,90,216,90,'C',306,90,368,158,350,256,'Q',216,356,82,256,'Z'];
   shape(c,shl,radial(c,196,154,190,c0,c1,c2));clearSh(c);
   for(let i=-4;i<=4;i++){
    let a=i*.24;
    shape(c,[216,318,216+sin(a)*152,318-cos(a)*226],null,'#ffffff55',3.2);
   }
   ball(c,216,228,48,46,['#ffffff','#dff9ff','#b099ff','#5e4c9e'],.95);
   for(let i=0;i<10;i++)extraSparkle(c,range(118,314),range(114,296),range(4,10),'#eaffffdd');
  }else if(d==='pineapple-ring'){
   shadow(c,15,14,4,'rgba(64,38,4,.42)');
   oval(c,216,216,144,140,radial(c,186,184,164,c0,c1,c2));clearSh(c);
   c.save();c.globalCompositeOperation='destination-out';oval(c,216,216,42,42,'#fff');c.restore();
   c.save();oval(c,216,216,142,138);c.clip();
   for(let i=0;i<24;i++){let a=TAU*i/24;shape(c,[216,216,216+cos(a)*148,216+sin(a)*148],null,i%2?'#fff8b855':'#a8640833',3)}
   shine(c,168,156,56,22,.48,-.5);
   c.restore();
  }else if(d==='cheese-boat'){
   shadow(c,16,15,5,'rgba(52,22,8,.46)');
   oval(c,216,224,158,94,radial(c,216,224,160,'#7c3530','#4e1c1b','#2b0d0d'),null,0,-.18);clearSh(c);
   oval(c,216,220,136,72,radial(c,192,204,136,c0,c1,c2),null,0,-.18);
   for(let i=0;i<14;i++)oval(c,range(122,310),range(180,256),range(8,22),range(5,12),pick(['#c86b1866','#fff6bd88']),null,0,range(0,TAU));
   shine(c,182,200,48,14,.55,-.24);
  }else{
   // Bowl / tart shell base
   shadow(c,16,15,5,'rgba(48,24,8,.42)');
   if(d==='blueberry-top'){
    star(c,216,218,150,18,'#e5b368','#a66a24');clearSh(c);
    oval(c,216,218,128,124,radial(c,196,196,134,c0,c1,c2));
    for(let i=0;i<14;i++){
     let a=range(0,TAU),rr=i<4?i*16:range(42,96);
     ball(c,216+cos(a)*rr,218+sin(a)*rr,22,20,['#9ba4d4','#525b91','#232547'],.72);
    }
   }else{
    oval(c,216,218,144,138,radial(c,188,188,156,'#fffdfa','#e2d8cb','#b09e8c'));clearSh(c);
    oval(c,216,218,126,120,radial(c,192,188,136,c0,c1,c2));
    if(d==='torched-sugar'){
     for(let i=0;i<22;i++)oval(c,range(128,304),range(134,300),range(8,26),range(5,16),pick(['#692c0555','#d97b1444','#fff6ba55']),null,0,range(0,TAU));
     shape(c,[138,188,212,216,288,174,'M',212,216,238,296],null,'#4a1d04aa',2.4);
     shine(c,176,174,56,22,.62,-.36);
    }else if(d==='mango-sago'){
     for(let [mx,my] of [[168,174],[248,182],[184,256],[258,248],[214,212]])rect(c,mx-18,my-18,36,36,8,'#ffbc24','#fff0a0',1.2);
     for(let i=0;i<24;i++)oval(c,range(118,314),range(126,306),6.5,6.5,'#ffffffcc');
     for(let i=0;i<16;i++)oval(c,range(118,314),range(126,306),5,3,'#e84c4e',null,0,range(0,TAU));
    }else if(d==='mango-milk'){
     shine(c,174,166,52,20,.6,-.4);
     for(let [mx,my,ma] of [[186,216,-.4],[246,204,.5],[216,258,.1]])oval(c,mx,my,36,20,lin(c,mx-28,my-14,mx+28,my+14,'#ffe475','#f7a40d'),null,0,ma);
    }else if(d==='bingfen'){
     for(let i=0;i<20;i++)oval(c,range(122,310),range(128,302),9,6,pick(['#d92d3a','#fffaf0','#b5783a','#8cc244']),null,0,range(0,TAU));
     for(let i=0;i<14;i++)extraIceCube(c,range(138,294),range(140,290),12,11,range(-.6,.6),'#fff2d6');
     shine(c,174,168,54,18,.5,-.35);
    }
   }
  }
  break;
 }
 case 'cupDrink':{
  // Tilted straw peeking top-right
  local(c,248,118,.34,()=>{
   shadow(c,4,4,2,'rgba(36,20,10,.32)');
   rect(c,-10,-72,20,118,6,lin(c,-10,0,10,0,c3,'#ffffffaa',c3));clearSh(c);
  });
  // Tapered cold drink cup silhouette
  shadow(c,18,16,5,'rgba(44,24,10,.42)');
  let cup=[114,132,318,132,286,356,146,356,'Z'];
  shape(c,cup,lin(c,124,142,308,354,c0,c1,c2));clearSh(c);
  c.save();path(c,cup);c.clip();
  // Diagonal swirl / layered drink art
  for(let i=0;i<4;i++)shape(c,[104,200+i*42,'Q',216,174+i*38,328,220+i*36],null,i%2?'#ffffff4a':c3+'55',18);
  // Translucent ice cubes inside cup
  if(!['whip-frappe','snow-berry'].includes(d)){
   for(let [ix,iy,ia] of [[168,184,-.3],[236,196,.4],[198,228,-.15],[256,246,.2]])extraIceCube(c,ix,iy,19,17,ia,'#ffffff');
  }
  // Boba pearls at bottom
  if(d==='ruby-boba'||d==='taro-boba'){
   for(let i=0;i<16;i++)ball(c,156+(i%5)*28+range(-6,6),326-floor(i/5)*24+range(-5,5),13,13,d==='ruby-boba'?['#ff8c9e','#d91f48','#5c081a']:['#a885c7','#52366e','#241536'],.8);
  }
  if(d==='green-grape'){
   for(let i=0;i<8;i++)ball(c,158+range(0,116),range(168,312),18,17,['#e8ffbd','#8dd944','#438016'],.6);
  }
  if(d==='peach-tea'){
   for(let [px,py] of [[182,256],[244,234]])oval(c,px,py,30,22,'#ff9eb099',null,0,.4);
  }
  shine(c,148,228,16,96,.44,.12);
  extraDewDrops(c,216,246,72,9);
  c.restore();
  // Whipped cream dome lid vs flat rim
  oval(c,216,134,104,22,radial(c,196,128,108,'#ffffff','#f0ece6','#c9bfb4'),'rgba(255,255,255,.46)',1.4);
  if(d==='whip-frappe'||d==='snow-berry'||d==='taro-boba'||d==='purple-swirl'){
   ball(c,216,118,74,34,['#ffffff','#f7f4ee','#ddd2c5'],.25);
   ball(c,216,98,46,28,['#ffffff','#f7f4ee','#ddd2c5'],.3);
   if(d==='snow-berry')ball(c,228,84,22,24,['#ff9eb0','#e32436','#8e0d1a'],.7);
  }
  break;
 }
 case 'fizzyPouch':{
  let liq=[54,60,'C',138,52,294,52,378,60,'C',386,142,386,292,378,376,'C',294,384,138,384,54,376,'C',46,292,46,142,54,60,'Z'];
  shape(c,liq,radial(c,196,178,242,c0,c1,c2));
  c.save();path(c,liq);c.clip();
  for(let i=0;i<6;i++){
   let y=82+i*56;
   shape(c,[30,y,'C',130,y-22,220,y+24,404,y-14],null,i%2?'rgba(255,255,255,.3)':'rgba(255,255,255,.18)',14);
  }
  if(d==='lemon-fizz'){
   for(let [lx,ly,lr,la] of [[156,162,48,.2],[276,266,44,-.4]]){
    local(c,lx,ly,la,()=>{
     oval(c,0,0,lr,lr,'#ffe033','#fffef0',5);
     for(let k=0;k<8;k++){let a=TAU*k/8;shape(c,[0,0,cos(a)*lr*.85,sin(a)*lr*.85],null,'#fffbd6cc',3)}
    });
   }
  }else if(d==='sakura-fizz'){
   for(let [sx,sy,sr,sa] of [[148,148,24,.3],[284,174,20,-.5],[174,296,22,.1],[278,284,18,.6],[214,228,16,-.2]])extraBlossom(c,sx,sy,sr,'#ffa6c8','#fff2a8',sa);
  }else if(d==='mung-slush'){
   dust(c,216,220,165,420,['#2f5922','#8cb05c','#eef7d4','#4b6e29'],2.6);
  }else if(d==='cosmic-soda'){
   oval(c,168,166,118,98,radial(c,168,166,118,'#ff77d666','#6b52ff33','#00000000'));
   oval(c,268,268,128,118,radial(c,268,268,128,'#7cf6ff66','#528aff33','#00000000'));
   for(let i=0;i<18;i++)extraSparkle(c,range(68,364),range(74,358),range(4,12),pick(['#ffffffea','#a8ffffdd','#ffbae4dd']));
  }
  for(let i=0;i<78;i++){
   let bx=range(56,376),by=range(64,368),br=range(1.4,7.4);
   oval(c,bx,by,br,br,'#ffffff38','#ffffffa8',.8);
   if(br>3.4)oval(c,bx-br*.3,by-br*.3,br*.26,br*.2,'#ffffffff');
  }
  shine(c,152,136,104,48,.3,-.28);
  extraDewDrops(c,216,216,128,11);
  c.restore();
  break;
 }
 case 'corndogStick':{
  local(c,212,216,-.62,()=>{
   // Bamboo skewer stick
   shadow(c,8,8,3,'rgba(44,18,6,.42)');
   rect(c,-9,92,18,96,7,lin(c,-9,140,9,140,'#805128','#ebd19c','#9e6d39'));clearSh(c);
   if(d==='scored-sausage'){
    shadow(c,16,15,5,'rgba(52,16,6,.48)');
    rect(c,-58,-146,116,246,56,lin(c,-58,0,58,0,c2,c1,c0,c1,c2));clearSh(c);
    c.save();rect(c,-56,-144,112,242,54,'#00000000');c.clip();
    for(let i=-3;i<=3;i++)shape(c,[-60,i*36-18,60,i*36+18,'M',-60,i*36+18,60,i*36-18],null,'#4a0b0588',4.5);
    shine(c,-22,-32,16,86,.58,0);
    dust(c,0,-20,90,48,['#fff3c4','#cc3d0e','#5e8c24'],2.2);
    c.restore();
   }else{
    // Crunchy golden corn dog + ketchup/mustard zigzag
    shadow(c,16,15,5,'rgba(56,24,6,.48)');
    rect(c,-64,-144,128,246,60,lin(c,-64,0,64,0,c2,c1,c0,c1,c2));clearSh(c);
    c.save();rect(c,-62,-142,124,242,58,'#00000000');c.clip();
    dust(c,0,-20,124,260,['#6b3105','#f5c14d','#fff2ba','#b86214'],3.4);
    let zig=[-48,-102,'C',62,-82,-54,-38,54,-18,'C',-54,14,58,42,-44,68];
    c.lineCap='round';
    shape(c,zig,null,c3,15);shape(c,[-44,-88,'C',54,-66,-48,-24,48,2,'C',-48,28,50,58,-38,80],null,'#ffd836',11);
    shine(c,-22,-38,16,74,.28,0);
    c.restore();
   }
  });
  break;
 }
 case 'ballCluster':{
  const n=s.zoneCount||(d==='durian-lobes'?3:d==='twin-cherry'?2:6);
  if(d==='twin-cherry'){
   shape(c,[162,254,'Q',202,138,242,88,'M',272,254,'Q',248,148,242,88],null,'#4a7a22',7);
   leaf(c,242,88,-.55);
   ball(c,160,262,64,58,[c0,c1,c2,'#26040a'],.92);
   ball(c,272,262,64,58,[c0,c1,c2,'#26040a'],.92);
  }else if(d==='durian-lobes'){
   for(let [dx,dy,da] of [[156,222,-.32],[276,228,.28],[216,178,.04]]){
    local(c,dx,dy,da,()=>{
     ball(c,0,0,74,56,[c0,c1,c2],.32);
     shape(c,[-38,-8,'Q',0,12,38,-6],null,'#b5741044',5);
    });
   }
  }else if(d==='muscat-cluster'){
   shape(c,[216,84,216,128],null,'#5b4628',9);leaf(c,216,112,-.6);
   const pts=[[178,158],[254,158],[144,216],[216,216],[288,216],[180,276],[252,276],[216,326]];
   for(let [gx,gy] of pts)ball(c,gx,gy,46,44,[c0,c1,c2],.78);
  }else{
   for(let i=0;i<min(6,n-1);i++){
    let a=TAU*i/min(6,n-1);
    let gx=216+sin(a)*92,gy=216-cos(a)*86;
    ball(c,gx,gy,48,46,[c0,c1,c2],d==='bayberry'?.18:.58);
    if(d==='takoyaki'){
     oval(c,gx,gy-16,34,14,'#3b1808cc');shape(c,[gx-26,gy-18,'Q',gx,gy-6,gx+26,gy-18],null,'#fff5db',4);
     dust(c,gx,gy-16,22,12,['#2d6e26','#f0be7a'],2.4);
    }else if(d==='sesame-glaze'){
     dust(c,gx,gy,34,20,['#fff5cc','#e0a83a'],1.8);
    }else if(d==='lychee-peel'){
     shape(c,[gx-34,gy+12,'Q',gx,gy+54,gx+34,gy+12],null,c3,18);
    }else if(d==='bayberry'){
     dust(c,gx,gy,40,36,[c0,'#6e0a26','#ffffffbb'],2.2);
    }
   }
   ball(c,216,216,52,50,[c0,c1,c2],d==='bayberry'?.18:.58);
   if(d==='takoyaki'){
    oval(c,216,198,38,16,'#3b1808cc');shape(c,[188,196,'Q',216,210,244,196],null,'#fff5db',4.5);
    dust(c,216,198,26,14,['#2d6e26','#f0be7a'],2.5);
   }else if(d==='bayberry')dust(c,216,216,42,40,[c0,'#6e0a26','#ffffffbb'],2.2);
  }
  break;
 }
 case 'dumpling':{
  shadow(c,18,16,5,'rgba(56,36,14,.42)');
  oval(c,216,228,144,126,radial(c,192,196,154,c0,c1,c2));clearSh(c);
  if(d==='scallion-sesame'){
   // Crispy pan-fried bottom halo peeking out
   oval(c,216,328,128,28,'#a3551288');
  }
  c.save();oval(c,216,228,142,124);c.clip();
  for(let i=0;i<14;i++){
   let a=TAU*i/14;
   shape(c,[216+cos(a)*16,188+sin(a)*12,'Q',216+cos(a+.2)*72,188+sin(a+.2)*58,216+cos(a+.15)*136,218+sin(a+.15)*112],null,'#b89c7e4d',3);
   shape(c,[216+cos(a)*16,188+sin(a)*12,'Q',216+cos(a+.2)*70,186+sin(a+.2)*56,216+cos(a+.15)*130,214+sin(a+.15)*108],null,'#ffffff94',2);
  }
  oval(c,216,188,26,20,radial(c,210,182,28,c0,c1,'#c7ad8a'));
  if(d==='scallion-sesame'){
   for(let i=0;i<28;i++)oval(c,range(136,296),range(136,286),3.6,2.2,'#1e140f',null,0,range(0,TAU));
   for(let i=0;i<12;i++)oval(c,range(148,284),range(150,276),7.5,4.2,'#5aa62a','#b8e86a',1.2,range(0,TAU));
  }else{
   oval(c,216,228,84,66,radial(c,216,228,88,'#f2b33d38','#f2a32d18','#00000000'));
  }
  shine(c,168,176,34,14,.5,-.45);
  c.restore();
  break;
 }
 case 'bubbleWaffle':{
  shadow(c,16,15,5,'rgba(64,34,8,.46)');
  let hex=[216,66,346,142,346,292,216,368,86,292,86,142,'Z'];
  shape(c,hex,radial(c,216,216,162,c1,c2,'#7a3e0b'));clearSh(c);
  for(let row=-2;row<=2;row++){
   let cnt=5-abs(row);
   for(let col=0;col<cnt;col++){
    let bx=216+(col-(cnt-1)/2)*64,by=216+row*56;
    ball(c,bx,by,28,27,[c0,c1,c2],.48);
   }
  }
  break;
 }
 case 'friesBundle':{
  // Golden crisp fanned French fries emerging from red-cream pocket sleeve
  for(let i=-4;i<=4;i++){
   local(c,216+i*22,196+abs(i)*6,i*.09,()=>{
    shadow(c,5,5,2,'rgba(56,28,6,.36)');
    rect(c,-12,-112-abs(i%2)*16,24,186,5,lin(c,-12,0,12,0,'#b86e0c',c0,c1,'#965208'));clearSh(c);
    dust(c,0,-36,24,8,['#fffdf0'],1.4);
   });
  }
  // Retro crimson-cream paper carton pocket
  shadow(c,14,14,4,'rgba(48,14,10,.46)');
  shape(c,[114,228,'Q',216,262,318,228,288,366,144,366,'Z'],lin(c,114,228,318,366,'#f03a3a',c3,'#851114'));clearSh(c);
  oval(c,216,296,42,32,'#fff8e6');
  oval(c,216,296,26,20,radial(c,210,290,26,'#ff594d','#c21414'));
  break;
 }
 case 'crayfish':{
  // Sculptural top-down spicy scarlet crayfish with garlic butter & scallions
  shape(c,[188,118,'C',138,68,86,88,68,142,'M',244,118,'C',294,68,346,88,364,142],null,'#8f1c0b',4);
  for(let sgn of [-1,1]){
   local(c,216,216,0,()=>{
    c.scale(sgn,1);
    for(let i=0;i<3;i++)shape(c,[42,-8+i*32,96,-2+i*36,118,24+i*34],null,c2,12);
    // Plump curved claw
    shadow(c,8,8,3,'rgba(52,10,6,.42)');
    shape(c,[38,-36,'Q',86,-76,84,-138,'Q',58,-102,42,-66,'Z'],lin(c,42,-132,84,-52,c0,c1,c2));
    shape(c,[84,-138,'Q',114,-116,94,-66,'Q',82,-84,84,-138,'Z'],lin(c,82,-132,104,-66,c0,c1,c2));clearSh(c);
   });
  }
  // Tail fan
  for(let a of [-.48,-.24,0,.24,.48])local(c,216,312,a,()=>oval(c,0,34,20,38,lin(c,0,0,0,70,c1,c2)));
  // Segmented carapace body
  for(let i=3;i>=0;i--)oval(c,216,218+i*24,62-i*8,28,radial(c,200,210+i*24,64,c0,c1,c2));
  oval(c,216,174,64,74,radial(c,192,148,88,c0,c1,c2));
  oval(c,192,122,7,7,'#1a0c0a');oval(c,240,122,7,7,'#1a0c0a');
  // Garlic butter & scallion flecks
  dust(c,216,204,88,42,['#ffe480','#fff3c4','#d47a14'],3.4);
  for(let i=0;i<10;i++)oval(c,range(168,264),range(148,292),6,3.6,'#5aa62a','#b8e86a',1,range(0,TAU));
  break;
 }
 case 'splitFruit':{
  if(d==='frost-berry'){
   shadow(c,16,15,5,'rgba(64,12,24,.44)');
   let bp=[216,104,'C',124,104,78,202,138,296,'Q',216,396,294,296,'C',354,202,308,104,216,104,'Z'];
   shape(c,bp,radial(c,182,172,188,c0,c1,c2));clearSh(c);
   for(let i=0;i<44;i++)oval(c,range(128,304),range(144,322),3.2,5.6,'#ffd86b','#8f240e',.5,range(-.3,.3));
   leaf(c,216,112,-2.6);leaf(c,216,112,-.55);leaf(c,216,112,-1.57);
   dust(c,216,226,120,160,['#ffffffcc','#d6f7ffbb'],2.8);
   shine(c,168,182,30,52,.44,.32);
  }else if(d==='cantaloupe'){
   let rind=[78,218,'C',104,356,328,356,354,218,'C',312,182,120,182,78,218,'Z'];
   shadow(c,16,14,5,'rgba(56,30,10,.42)');
   shape(c,rind,radial(c,216,292,158,'#a3c978','#668c40','#3d5922'));clearSh(c);
   shape(c,[88,218,'C',122,316,310,316,344,218,'C',298,128,134,128,88,218,'Z'],radial(c,192,172,156,c0,c1,c2));
   for(let i=-3;i<=3;i++)shape(c,[216+i*32,146,216+i*36,282],null,'#fff2cc44',2.2);
   shine(c,180,174,52,20,.45,-.2);
  }else{
   // Circular/oval halved fruits (passion, mangosteen, avocado, pitaya, fig, pomegranate)
   shadow(c,16,15,5,'rgba(44,18,22,.46)');
   oval(c,216,216,146,142,radial(c,186,184,164,c3,c2,'#1e0d18'));clearSh(c);
   oval(c,216,216,128,124,radial(c,192,192,138,c0,c1,c2));
   if(d==='passion-seeds'){
    for(let i=0;i<34;i++){let a=range(0,TAU),rr=sqrt(rand())*98;oval(c,216+cos(a)*rr,216+sin(a)*rr,8.5,6.5,'#29160a','#ffca47',1.4,range(0,TAU))}
   }else if(d==='mangosteen'){
    oval(c,216,216,112,108,radial(c,196,196,118,'#6e1836','#38081a'));
    ring(c,216,216,44,6,(x,y,a)=>ball(c,x,y,38,32,['#ffffff','#f4f1ea','#d4ccdc'],.48,a));
   }else if(d==='avocado-pit'){
    oval(c,216,216,128,144,radial(c,192,190,148,'#ecffad','#a4cf44','#567d20'));
    ball(c,216,246,56,60,['#d9a074','#7a3f1a','#2e1206'],.58);
   }else if(d==='pitaya-seeds'){
    oval(c,216,216,118,114,radial(c,196,192,126,'#fffcff','#f2ecf5','#e0d6e6'));
    for(let i=0;i<84;i++){let a=range(0,TAU),rr=sqrt(rand())*102;oval(c,216+cos(a)*rr,216+sin(a)*rr,2.6,4.2,'#1e1624',null,0,range(0,TAU))}
   }else if(d==='fig-honey'){
    for(let i=0;i<24;i++){let a=TAU*i/24;shape(c,[216,216,216+cos(a)*106,216+sin(a)*102],null,'#ffdf9e44',2)}
    dust(c,216,216,96,65,['#ffcb69','#a81c36','#fff4d6'],2.5);
    oval(c,206,238,24,18,'#ffbc3b88');
   }else if(d==='pomegranate'){
    for(let i=0;i<56;i++){let a=range(0,TAU),rr=sqrt(rand())*104;oval(c,216+cos(a)*rr,216+sin(a)*rr,12,10,radial(c,212+cos(a)*rr,212+sin(a)*rr,14,'#ff8c9e','#d9142c','#6e0612'));oval(c,213+cos(a)*rr,213+sin(a)*rr,3,2,'#ffffffaa')}
   }
  }
  break;
 }
 case 'dinoEgg':{
  shadow(c,16,16,5,'rgba(32,48,42,.42)');
  let egg=[216,86,'C',128,86,98,176,104,264,'C',110,334,158,362,216,362,'C',274,362,322,334,328,264,'C',334,176,304,86,216,86,'Z'];
  shape(c,egg,radial(c,180,152,210,c0,c1,c2));clearSh(c);
  c.save();path(c,egg);c.clip();
  for(let i=0;i<16;i++)oval(c,range(116,316),range(112,338),range(8,22),range(6,16),c3+'66',null,0,range(0,TAU));
  // Jagged dark gap peeking baby dino eyes
  let crack=[104,218,148,196,178,226,216,192,254,228,286,196,332,220,332,248,286,226,254,256,216,222,178,254,148,226,104,244,'Z'];
  shape(c,crack,'#1c382e');
  ball(c,188,224,14,14,['#ffef9e','#e0a81c','#2e2408'],.8);
  ball(c,244,224,14,14,['#ffef9e','#e0a81c','#2e2408'],.8);
  oval(c,188,224,5,10,'#0e1714');oval(c,244,224,5,10,'#0e1714');
  shine(c,168,148,38,18,.48,-.45);
  c.restore();
  break;
 }
 case 'ribbonBow':{
  if(d==='butterfly'){
   oval(c,216,216,168,148,radial(c,216,216,168,c0+'48',c3+'30','#00000000'));
   for(let sgn of [-1,1])local(c,216,216,0,()=>{
    c.scale(sgn,1);
    let up=[-6,-16,'C',-44,-138,-178,-126,-156,-12,'C',-144,44,-72,38,-6,0,'Z'];
    let lo=[-6,8,'C',-62,18,-132,76,-106,132,'C',-76,162,-26,108,-6,38,'Z'];
    shape(c,up,radial(c,-86,-66,130,c0,c1,c2),'#e8ffffaa',2);
    shape(c,lo,radial(c,-64,82,92,c3,c1,c2),'#ffe0ffaa',1.8);
    extraSparkle(c,-96,-54,9,'#ffffffea');extraSparkle(c,-72,72,7,'#ffffffdd');
   });
   oval(c,216,216,10,56,'#211438','#8ef7ff',1.5);
  }else if(d==='custom-heart'){
   if(s.dark)oval(c,216,218,166,156,radial(c,216,218,166,c0+'48',c1+'2a','#00000000'));
   shadow(c,16,15,5,'rgba(44,18,28,.38)');
   let ht=[216,138,'C',172,70,74,106,86,196,'C',98,274,174,316,216,356,'C',258,316,334,274,346,196,'C',358,106,260,70,216,138,'Z'];
   shape(c,ht,radial(c,174,158,202,c0,c1,c2));clearSh(c);
   c.save();path(c,ht);c.clip();
   if(s.shellStyle==='cookie')dust(c,216,216,138,140,[c0,c2,'#5c311077'],2.4);
   else shine(c,152,158,42,18,s.shellStyle==='sugar'?.58:.36,-.52);
   c.fillStyle=lin(c,100,100,320,340,'rgba(255,250,242,.14)','rgba(255,255,255,0)','rgba(32,12,24,.22)');c.fillRect(60,80,310,300);
   if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(118,314),range(134,300),range(4,10),'#ffffffd8');
   c.restore();
  }else if(d==='rose-heart'){
   shadow(c,16,15,5,'rgba(84,22,46,.38)');
   let ht=[216,138,'C',172,70,74,106,86,196,'C',98,274,174,316,216,356,'C',258,316,334,274,346,196,'C',358,106,260,70,216,138,'Z'];
   shape(c,ht,radial(c,178,162,198,c0,c1,c2),'rgba(164,52,96,.22)',1.4);clearSh(c);
   extraFacetHighlight(c,[122,162,216,144,242,218,154,246,'Z'],.24);
   shine(c,152,158,36,16,.72,-.55);
   extraSparkle(c,268,176,12,'#ffffffea');extraSparkle(c,184,278,8,'#ffffffdd');
  }else{
   // Plump sugar-glazed ribbon bow
   for(let sgn of [-1,1])local(c,216,208,0,()=>{
    c.scale(sgn,1);
    shadow(c,12,12,4,'rgba(72,24,44,.36)');
    shape(c,[18,22,86,152,52,166,10,54,'Z'],lin(c,10,22,86,166,c1,c2));
    shape(c,[14,0,'C',78,-102,162,-68,154,10,'C',148,74,78,86,14,16,'Z'],radial(c,88,-18,104,c0,c1,c2));clearSh(c);
    shine(c,86,-28,38,11,.68,-.25);
   });
   ball(c,216,208,34,34,[c0,c1,c3],.85);
  }
  break;
 }
 case 'crystalCluster':{
  if(d==='custom-crystal'){
   if(s.dark)oval(c,216,216,166,154,radial(c,216,216,166,c0+'48',c1+'28','#00000000'));
   const acc=s.fill2?'#'+s.fill2:c3;
   const shards=[[-96,246,-132,128,-54,218,c2],[-52,258,-72,88,6,232,c1],[6,264,0,62,64,232,c0],[52,258,76,94,108,236,c1],[94,252,138,142,118,256,acc]];
   for(let [x1,y1,tx,ty,x2,y2,col] of shards){
    shadow(c,10,10,3,'rgba(18,16,42,.34)');
    shape(c,[216+x1,y1,216+tx,ty,216+x2,y2,216+(x1+x2)/2,y2+68,'Z'],lin(c,216+tx,ty,216+x2,y2+68,c0,col,c2));clearSh(c);
    shape(c,[216+tx,ty,216+x1*.6+x2*.4,y1-8,216+x1,y1,'Z'],'rgba(255,255,255,.28)');
    shape(c,[216+tx,ty,216+(x1+x2)/2,y2+68,216+x2,y2,'Z'],'rgba(18,12,32,.18)');
   }
   if(s.sparkles)for(let i=0;i<12;i++)extraSparkle(c,range(118,314),range(96,288),range(4,10),'#ffffffd8');
   break;
  }
  if(s.dark)oval(c,216,216,164,152,radial(c,216,216,164,c0+'4a',c1+'28','#00000000'));
  const shards=[[-96,246,-132,128,-54,218,c2],[-52,258,-72,88,6,232,c1],[6,264,0,62,64,232,c0],[52,258,76,94,108,236,c1],[94,252,138,142,118,256,c3]];
  for(let [x1,y1,tx,ty,x2,y2,col] of shards){
   shadow(c,10,10,3,'rgba(18,16,42,.38)');
   shape(c,[216+x1,y1,216+tx,ty,216+x2,y2,216+(x1+x2)/2,y2+68,'Z'],lin(c,216+tx,ty,216+x2,y2+68,c0,col,c2),'rgba(255,255,255,.34)',1);clearSh(c);
   extraFacetHighlight(c,[216+tx,ty,216+x1*.6+x2*.4,y1-8,216+x1,y1,'Z'],.3);
   shape(c,[216+tx,ty,216+(x1+x2)/2,y2+68,216+x2,y2,'Z'],'rgba(18,12,32,.2)');
  }
  for(let i=0;i<10;i++)extraSparkle(c,range(118,314),range(96,288),range(4,12),'#ffffffea');
  break;
 }
 case 'galaxyOrb':{
  if(s.dark)oval(c,216,216,166,158,radial(c,216,216,166,c0+'58',c1+'34','#00000000'));
  shadow(c,18,16,5,'rgba(14,14,38,.48)');
  oval(c,216,216,144,142,radial(c,178,170,188,c0,c1,c2));clearSh(c);
  c.save();oval(c,216,216,142,140);c.clip();
  if(d==='nebula'){
   oval(c,168,186,96,74,radial(c,168,186,96,c3+'bb','#00000000'));
   for(let i=0;i<42;i++)oval(c,range(92,340),range(92,340),range(1.2,3.4),range(1.2,3.4),pick(['#ffffff','#a8ffff','#ffc2ec']));
   for(let i=0;i<10;i++)extraSparkle(c,range(112,320),range(112,320),range(5,13),'#ffffffea');
  }else if(d==='firefly'){
   for(let i=0;i<14;i++){let fx=range(118,314),fy=range(118,314),fr=range(8,22);oval(c,fx,fy,fr,fr,radial(c,fx,fy,fr,'#fffab8ee','#ffcf3a66','#ffcf3a00'));oval(c,fx,fy,3,3,'#ffffff')}
  }else if(d==='sakura-dome'){
   for(let [sx,sy,sr,sa] of [[176,174,26,.3],[258,204,22,-.4],[198,266,24,.1],[252,262,18,.6],[154,238,17,-.2]])extraBlossom(c,sx,sy,sr,'#ff9ec4','#fff3a6',sa);
   dust(c,216,216,118,48,['#ffe885','#ffffffdd'],3);
  }else if(d==='amber-bee'){
   for(let i=0;i<16;i++)oval(c,range(128,304),range(128,304),18,16,null,'#a6520633',2);
   local(c,216,216,-.4,()=>{
    oval(c,-18,-18,22,12,'#ffffff99',null,0,-.5);oval(c,18,-18,22,12,'#ffffff99',null,0,.5);
    oval(c,0,0,28,18,'#ffcb29','#301604',2);
    for(let x of [-10,0,10])shape(c,[x,-16,x,16],null,'#2b1404',5);
   });
  }
  shine(c,168,148,58,26,.68,-.48);
  c.restore();
  extraRimAO(c,216,216,144,142,.18);
  break;
 }
 case 'sushiRoll':{
  // 17 bespoke Japanese sushi & wagashi silhouettes
  if(d==='tamago'){
   local(c,216,216,-.14,()=>{
    shadow(c,16,15,5,'rgba(64,34,6,.42)');
    rect(c,-144,-92,288,184,26,lin(c,0,-92,0,92,c0,c1,c2));clearSh(c);
    c.save();rect(c,-142,-90,284,180,24,'#00000000');c.clip();
    for(let i=-2;i<=2;i++)shape(c,[-146,i*34,'Q',0,i*34+8,146,i*34-4],null,i%2?'#a8640855':'#fff8c455',6);
    extraCrumbTexture(c,0,0,130,60,['#c97b1255','#fff8d666']);
    rect(c,-26,-96,52,192,4,'#14241a');
    for(let i=0;i<14;i++)oval(c,range(-20,20),range(-80,80),3,1.5,'#2d473666');
    shine(c,-62,-44,58,18,.34,-.18);
    c.restore();
   });
  }else if(d==='nigiri'||d==='mentaiko-roll'){
   local(c,216,216,-.18,()=>{
    shadow(c,16,16,5,'rgba(56,24,8,.46)');
    oval(c,0,26,126,64,radial(c,-20,16,136,'#fffefa','#f0ece0','#cfc7b8'));clearSh(c);
    let fish=[-152,16,'C',-138,-78,-36,-88,26,-78,'C',108,-66,156,-14,148,26,'C',84,48,-84,54,-152,16,'Z'];
    shape(c,fish,lin(c,-120,-64,120,38,c0,c1,c2));
    c.save();path(c,fish);c.clip();
    if(d==='nigiri'){
     for(let i=-3;i<=3;i++)shape(c,[i*44-22,-84,'Q',i*44+6,-20,i*44-16,54],null,'#3b120466',7);
     shine(c,-36,-32,76,16,.52,-.08);
     dust(c,0,-10,96,26,['#fff5c8','#e6be6c'],2);
    }else{
     for(let i=-4;i<=4;i++)shape(c,[i*36-18,-86,'Q',i*36+12,-14,i*36-8,54],null,'rgba(255,244,230,.58)',5);
     extraGlazeDrip(c,[-98,-12,'C',-54,-46,24,22,92,-24],'#ff825c','rgba(255,240,225,.6)',18);
     for(let i=0;i<16;i++)oval(c,range(-92,92),range(-42,16),range(4,10),range(2,5),'rgba(92,28,8,.42)',null,0,range(0,TAU));
    }
    c.restore();
    if(d==='nigiri')rect(c,-20,-82,40,146,3,'#14241a');
   });
  }else if(d==='maki'){
   shadow(c,18,16,5,'rgba(24,20,12,.48)');
   oval(c,216,222,138,128,radial(c,188,168,176,'#2d4a3a','#14231b','#0a120e'));clearSh(c);
   oval(c,216,214,122,112,radial(c,196,192,132,'#fffefa','#f1ece0','#cfc7b8'));
   for(let i=0;i<90;i++){let a=range(0,TAU),rr=sqrt(rand())*108;oval(c,216+cos(a)*rr,214+sin(a)*rr*.92,6,3.2,'#fffefa','#a89e8c33',.4,range(0,TAU))}
   oval(c,216,214,72,66,radial(c,196,196,76,c0,c1,c2));
   for(let i=0;i<28;i++){let a=range(0,TAU),rr=sqrt(rand())*58;oval(c,216+cos(a)*rr,214+sin(a)*rr*.92,4.4,4.2,pick(['#ff9470','#ffd4be','#d93f2b']))}
   extraGlazeDrip(c,[162,216,'Q',216,174,270,216],'rgba(255,212,188,.55)','rgba(255,255,255,.6)',14);
   shine(c,182,168,34,14,.42,-.45);
  }else if(d==='onigiri'){
   shadow(c,16,16,5,'rgba(44,36,24,.4)');
   let tri=[216,84,'C',262,84,358,248,344,306,'C',334,344,274,346,216,346,'C',158,346,98,344,88,306,'C',74,248,170,84,216,84,'Z'];
   shape(c,tri,radial(c,186,168,210,'#fffefa','#f3efe4','#d1c8b7'));clearSh(c);
   c.save();path(c,tri);c.clip();
   for(let i=0;i<160;i++)oval(c,range(96,336),range(102,338),7,3.8,pick(['#fffefa','#efeae0','#dfd8c9']),'#a59c8c38',.4,range(0,TAU));
   rect(c,148,238,136,118,8,lin(c,148,238,284,356,'#253d2e','#111d16','#09110c'));
   c.restore();
   oval(c,216,176,34,28,radial(c,206,168,36,'#ff8a9c',c3,'#8f1428'));
   shine(c,204,166,11,6,.68,-.4);
  }else if(d==='dorayaki'){
   shadow(c,18,16,5,'rgba(56,28,8,.46)');
   oval(c,216,238,144,116,radial(c,196,218,156,'#b36824','#7a3e0e','#401c05'));clearSh(c);
   oval(c,216,222,140,104,radial(c,216,222,142,'#6e232c','#3f1018'));
   oval(c,216,204,142,110,radial(c,186,168,176,c0,c1,c2));
   c.save();oval(c,216,204,142,110);c.clip();
   extraCrumbTexture(c,216,204,132,120,['#7d3e0a44','#ffe49e55']);
   shine(c,176,158,54,20,.38,-.3);
   c.restore();
   extraRimAO(c,216,204,142,110,.16);
  }else if(d==='taiyaki'){
   local(c,216,218,-.18,()=>{
    shadow(c,16,15,5,'rgba(56,28,6,.46)');
    let body=[-148,12,'C',-126,-84,-12,-98,64,-44,'Q',114,-82,152,-88,'Q',126,-16,156,56,'Q',106,44,64,28,'C',-12,92,-124,96,-148,12,'Z'];
    shape(c,body,radial(c,-36,-22,190,c0,c1,c2));clearSh(c);
    c.save();path(c,body);c.clip();
    for(let row=-1;row<=1;row++)for(let col=-1;col<=2;col++){
     oval(c,-38+col*34,row*28+(col%2)*12,18,16,null,'#75390a55',2.6);
    }
    oval(c,-92,-12,9,9,'#592806');oval(c,-94,-14,2.8,2.8,'#fff4d0');
    shape(c,[-126,18,'Q',-96,40,-68,20],null,'#7d232b',6);
    extraCrumbTexture(c,0,0,140,80,['#87410844','#ffe69e55']);
    c.restore();
   });
  }else if(d==='dango'){
   local(c,216,216,-.62,()=>{
    shadow(c,10,9,3,'rgba(44,24,10,.36)');
    rect(c,-6,-168,12,356,5,lin(c,-6,0,6,0,'#805128','#ebd19c','#9e6d39'));clearSh(c);
    const colsArr=[['#ffd4e2','#ff94b4','#c75274'],['#fffdf9','#f2ede2','#c4bba9'],['#c8f09c','#7cc248','#3f751c']];
    for(let i=0;i<3;i++)ball(c,0,-88+i*88,52,48,colsArr[i],.42);
   });
  }else if(d==='yokan'){
   local(c,216,216,-.12,()=>{
    shadow(c,16,15,5,'rgba(44,18,28,.42)');
    rect(c,-122,-102,244,204,22,lin(c,-122,-102,122,102,c0,c1,c2));clearSh(c);
    c.save();rect(c,-120,-100,240,200,20,'#00000000');c.clip();
    c.fillStyle=lin(c,-120,-100,120,100,'rgba(255,212,228,.55)','rgba(255,212,228,.08)','rgba(64,18,38,.45)');
    c.fillRect(-122,-102,244,204);
    for(let [bx,by,ba] of [[-48,-36,.3],[44,24,-.4],[12,-48,.8],[-42,48,.1]])extraBlossom(c,bx,by,24,'#ff9ec2','#fff2a8',ba);
    shine(c,-48,-52,64,18,.5,-.28);
    extraDewDrops(c,0,0,96,6);
    c.restore();
   });
  }else if(d==='ramen-egg'){
   shadow(c,16,15,5,'rgba(48,24,6,.44)');
   oval(c,216,218,128,146,radial(c,184,176,178,'#d69454','#94501c','#522609'));clearSh(c);
   oval(c,216,218,112,130,radial(c,192,188,136,'#fffef9','#f6efe0','#ddd0b8'));
   ball(c,216,232,68,70,['#ffda66','#ff8c12','#cf4b04','#8a2402'],.88);
   extraGlazeDrip(c,[172,224,'C',198,192,238,264,264,228],'rgba(255,152,24,.4)','rgba(255,255,255,.72)',10);
   shine(c,186,198,26,11,.85,-.5);
  }else if(d==='parfait'){
   shadow(c,16,16,5,'rgba(32,42,20,.44)');
   let glass=[138,148,294,148,256,334,176,334,'Z'];
   shape(c,[162,334,270,334,252,362,180,362,'Z'],lin(c,162,334,270,362,'#eaf2ef','#b0bfb8'));
   shape(c,glass,lin(c,148,148,284,334,c0,c1,c2));clearSh(c);
   c.save();path(c,glass);c.clip();
   c.fillStyle='#fffdf7cc';c.fillRect(130,224,180,28);
   c.fillStyle='#5c3a2499';c.fillRect(130,278,180,32);
   shine(c,166,234,14,72,.45,.15);
   c.restore();
   ball(c,216,132,74,48,[c0,c1,c2],.3);
   ball(c,166,144,24,24,['#fffdf7','#f0e8d6','#c7bca8'],.4);
   ball(c,266,144,24,24,['#fffdf7','#f0e8d6','#c7bca8'],.4);
   local(c,254,96,.38,()=>rect(c,-8,-46,16,78,5,'#d99b44'));
   for(let [wx,wy] of [[192,118],[236,126]])ball(c,wx,wy,16,16,['#fff8e6','#f2eadc','#cfc4b2'],.3);
  }else if(d==='sando'){
   local(c,216,216,-.06,()=>{
    shadow(c,16,16,5,'rgba(56,34,18,.38)');
    let tri=[-136,-116,144,116,-136,116,'Z'];
    shape(c,tri,lin(c,-120,-80,100,116,'#fffef9','#f7eee0','#dec9ad'));clearSh(c);
    c.save();path(c,tri);c.clip();
    shape(c,[-140,-124,152,124,126,148,-156,-98,'Z'],'#d19c5c');
    shape(c,[-140,104,150,104,150,130,-140,130,'Z'],'#d19c5c');
    shape(c,[-150,-116,-122,-116,-122,126,-150,126,'Z'],'#d19c5c');
    for(let [sx,sy] of [[-76,22],[-18,52],[46,84]])ball(c,sx,sy,30,26,['#ff9eb0','#e62436','#960e1c'],.55);
    c.restore();
    shine(c,-56,28,38,14,.32,.4);
   });
  }else if(d==='warabi'){
   shadow(c,16,15,5,'rgba(44,24,8,.42)');
   oval(c,216,218,144,136,radial(c,192,192,156,'#4d3020','#2e190e','#170c06'));clearSh(c);
   oval(c,216,218,124,116,radial(c,196,196,132,'#824e1c','#4a2409','#210d02'));
   for(let [wx,wy,wa] of [[168,176,.2],[246,184,-.3],[178,256,-.2],[252,248,.35],[214,214,.08]]){
    local(c,wx,wy,wa,()=>{
     shadow(c,5,5,2,'rgba(24,10,4,.42)');
     rect(c,-26,-24,52,48,12,lin(c,-26,-24,26,24,c0,c1,c2));clearSh(c);
     shine(c,-8,-8,14,6,.36,-.4);
    });
   }
   extraCrumbTexture(c,216,218,116,90,['#e6b65a99','#f5d68a88','#8f5d1e66']);
  }else if(d==='montblanc'){
   shadow(c,16,16,5,'rgba(48,26,10,.44)');
   oval(c,216,294,132,48,radial(c,192,282,138,'#e5b568','#a86c28','#663a0e'));clearSh(c);
   oval(c,216,232,118,96,radial(c,192,196,130,c0,c1,c2));
   for(let i=0;i<14;i++){
    let y=282-i*14,w=118-i*7.5;
    shape(c,[216-w,y,'C',216-w*.3,y-14,216+w*.3,y+12,216+w,y-4],null,i%2?c1:c2,9);
    shape(c,[216-w*.86,y-2,'Q',216,y-10,216+w*.86,y-6],null,'rgba(255,244,214,.3)',2);
   }
   ball(c,216,106,30,28,['#d9a06c','#8a461c','#3f1a06'],.6);
   dust(c,216,184,116,60,['#fffef6aa'],2);
  }else if(d==='matcha-crepe'){
   shadow(c,16,16,5,'rgba(24,42,16,.44)');
   let wd=[88,224,226,336,346,246,208,136,'Z'];
   shape(c,wd,lin(c,94,256,340,256,'#fffef6','#eef5d8',c1));clearSh(c);
   for(let i=0;i<8;i++){
    let t=i/8;
    shape(c,[88+t*18,224-t*4+i*12,'Q',156,282-i*10,224,336-i*15],null,i%2?c1:'#fffdf2',5.5);
   }
   shape(c,[88,224,'C',124,128,228,108,346,246,208,136,'Z'],radial(c,206,158,154,c0,c1,c2));
   extraCrumbTexture(c,206,166,92,70,['#2d591c66','#d9f2a866']);
  }else if(d==='octo-bento'){
   shadow(c,16,16,5,'rgba(36,18,12,.46)');
   rect(c,72,96,288,244,34,'#382018','#8c583a',4);clearSh(c);
   oval(c,156,218,74,98,radial(c,144,196,84,'#fffefa','#f0ece2','#d1c8b8'));
   for(let i=0;i<50;i++)oval(c,range(96,216),range(136,300),6,3.2,'#fffefa','#a89e8c33',.4,range(0,TAU));
   for(let [ox,oy,oa] of [[282,172,.22],[280,264,-.18]]){
    local(c,ox,oy,oa,()=>{
     for(let k=-2;k<=2;k++)shape(c,[k*9,12,'Q',k*17,32,k*22,42],null,c1,8);
     ball(c,0,-10,36,34,[c0,c1,c2],.55);
     oval(c,-11,-12,4,4,'#1a0d0a');oval(c,11,-12,4,4,'#1a0d0a');
    });
   }
  }else{
   // cheese-mochi
   local(c,216,218,-.08,()=>{
    shadow(c,16,15,5,'rgba(56,34,12,.42)');
    rect(c,-136,-92,272,184,38,lin(c,-136,-92,136,92,c0,c1,c2));clearSh(c);
    c.save();rect(c,-134,-90,268,180,36,'#00000000');c.clip();
    extraGlazeDrip(c,[-92,-22,'C',-24,42,38,-36,96,24],'#ffdc5c','rgba(255,255,232,.66)',28);
    for(let i=0;i<16;i++)oval(c,range(-110,110),range(-72,72),range(8,22),range(6,14),'rgba(148,74,14,.32)',null,0,range(0,TAU));
    shine(c,-48,-46,56,16,.44,-.24);
    c.restore();
   });
  }
  break;
 }
 case 'iceCreamCone':{
  if(d==='shaved-ice'){
   shadow(c,16,16,5,'rgba(36,52,72,.38)');
   oval(c,216,284,132,56,radial(c,192,274,136,'#ffffff','#dcebf2','#9cb5c4'));clearSh(c);
   let mound=[102,276,'C',104,132,164,86,216,86,'C',268,86,328,132,330,276,'Q',216,322,102,276,'Z'];
   shape(c,mound,radial(c,186,148,184,c0,c1,c2));
   c.save();path(c,mound);c.clip();
   extraCrumbTexture(c,216,196,126,180,['#ffffffaa','#c8f2ff88',c1+'88']);
   extraGlazeDrip(c,[122,158,'C',162,134,186,216,216,174,'C',246,136,274,204,312,156],c3,'rgba(255,255,255,.5)',22);
   c.restore();
   extraDewDrops(c,216,216,102,7);
  }else if(d==='mcflurry'){
   shadow(c,16,16,5,'rgba(44,28,18,.42)');
   let cup=[122,166,310,166,280,356,152,356,'Z'];
   shape(c,cup,lin(c,122,166,310,356,'#f4f7fc','#dce3ee','#b8c4d6'));clearSh(c);
   oval(c,216,166,94,34,radial(c,196,156,104,'#fffef9','#f0ece2','#d4cbb8'));
   ball(c,216,138,76,46,[c0,c1,c2],.32);
   extraCrumbTexture(c,216,146,84,90,['#2b1e1b','#4a342e','#1a110f']);
   local(c,268,94,.42,()=>rect(c,-9,-56,18,108,5,'#3d78d8'));
  }else{
   // Classic waffle cone base (cone/scoop coords already centered at x=216)
   local(c,0,206,0,()=>{
    shadow(c,16,16,5,'rgba(56,30,10,.42)');
    let cone=[146,16,286,16,216,166,'Z'];
    shape(c,cone,lin(c,146,16,286,16,'#a3601e','#e6a64c','#f5c97a','#b87124'));clearSh(c);
    c.save();path(c,cone);c.clip();
    for(let i=-5;i<=5;i++)shape(c,[216+i*22-120,0,216+i*22+120,180,'M',216+i*22+120,0,216+i*22-120,180],null,'#733b0c55',2.6);
    c.restore();
    if(d==='double-scoop'){
     ball(c,216,-4,74,62,[c0,c1,c2],.32);
     ball(c,216,-72,62,56,[c3,'#fff8e6',c1],.38);
     extraSprinkles(c,216,-72,48,14);
    }else if(d==='sundae'){
     ball(c,216,-14,76,56,[c0,c1,c2],.35);
     extraGlazeDrip(c,[162,-26,'C',184,-52,216,14,248,-36,'Q',268,-12,256,18],'#4a2010','rgba(255,255,255,.45)',14);
     ball(c,228,-66,22,22,['#ff9eb0','#e32436','#8e0d1a'],.75);
    }else if(d==='choco-cone'){
     ball(c,216,-6,76,58,[c0,c1,c2],.3);
     ball(c,216,-56,56,42,[c0,c1,c2],.36);
     extraGlazeDrip(c,[156,-8,'Q',216,28,274,-8],c3,'rgba(255,255,255,.4)',16);
    }else if(d==='sakura-soft'){
     for(let i=0;i<4;i++)oval(c,216,-12-i*26,78-i*14,28,radial(c,196,-18-i*26,82-i*12,c0,c1,c2));
     extraBlossom(c,254,-58,18,'#ff9ac2','#fff3a8',.3);
    }else if(d==='coconut-ash'){
     for(let i=0;i<4;i++)oval(c,216,-12-i*26,78-i*14,28,radial(c,196,-18-i*26,82-i*12,c0,c1,c2));
     extraSprinkles(c,216,-36,52,10,['#ffffff','#ffd84d','#ff8fb0']);
    }else{
     // soft-serve swirl
     for(let i=0;i<4;i++)oval(c,216,-10-i*27,80-i*15,29,radial(c,194,-18-i*27,86-i*13,c0,c1,c2));
     shape(c,[216,-106,'Q',232,-126,214,-138,'Q',200,-122,206,-102],c0);
    }
   });
  }
  break;
 }
 case 'popsicle':{
  local(c,216,204,-.18,()=>{
   // Rounded flat wooden popsicle stick
   shadow(c,10,9,3,'rgba(44,24,10,.38)');
   rect(c,-20,92,40,92,16,lin(c,-20,138,20,138,'#a36f3d','#f2d6a8','#ba8752'));clearSh(c);
   if(d==='watermelon-bar'){
    shadow(c,16,15,5,'rgba(52,16,18,.42)');
    let p=[-88,-126,'C',-88,-172,88,-172,88,-126,88,96,'Q',88,112,72,112,-72,112,'Q',-88,112,-88,96,'Z'];
    shape(c,p,lin(c,0,-168,0,112,c0,c1,c2,'#e8f5c8','#459e30'));clearSh(c);
    for(let [sx,sy] of [[-38,-82],[12,-104],[44,-66],[-28,-22],[28,-12],[-42,24]])oval(c,sx,sy,5,8,'#241410');
    shine(c,-42,-42,14,76,.48,0);
   }else{
    shadow(c,16,15,5,'rgba(44,22,12,.44)');
    let p=[-84,-128,'C',-84,-170,84,-170,84,-128,84,92,'Q',84,112,64,112,-64,112,'Q',-84,112,-84,92,'Z'];
    shape(c,p,lin(c,-84,-160,84,112,c0,c1,c2));clearSh(c);
    c.save();path(c,p);c.clip();
    if(d==='rainbow-bar'){
     const bands=['#ff6b8b','#ffc44d','#8ce870','#64d8f5','#b084ff'];
     for(let i=0;i<5;i++){c.fillStyle=bands[i];c.fillRect(-90,-172+i*58,180,62)}
    }else if(d==='magnum-almond'||d==='caramel-bar'){
     for(let i=0;i<18;i++)oval(c,range(-68,68),range(-132,88),range(5,10),range(4,7),d==='caramel-bar'?'#f7d082':'#f2d6a0',null,0,range(0,TAU));
     shape(c,[-88,-168,88,-168,88,-108,'Q',24,-138,-88,-96,'Z'],'rgba(255,255,255,.16)');
    }else if(d==='mint-choco-bar'){
     for(let i=0;i<24;i++)chip(c,range(-66,66),range(-134,88),range(3,9),'#301812');
    }else if(d==='mango-coat'||d==='lemon-slush-bar'||d==='berry-yogurt'){
     extraGlazeDrip(c,[-84,-56,'C',-24,-12,32,-78,84,-34],c3,'rgba(255,255,255,.46)',24);
    }else if(d==='taro-bar'||d==='durian-brick'){
     for(let i=0;i<5;i++)shape(c,[-86,-96+i*48,'Q',0,-72+i*44,86,-104+i*48],null,'rgba(255,255,255,.18)',10);
    }
    shine(c,-44,-36,14,82,.42,0);
    extraDewDrops(c,0,-12,72,7);
    c.restore();
    // Classic recessed twin vertical grooves
    shape(c,[-34,-118,-34,76,'M',34,-118,34,76],null,'rgba(0,0,0,.09)',8);
   }
  });
  break;
 }
 case 'snackBiscuit':{
  if(d==='oreo'){
   shadow(c,18,16,5,'rgba(24,18,22,.46)');
   oval(c,216,228,136,128,'#262023');clearSh(c);
   oval(c,216,216,134,124,'#f7f5f0');
   oval(c,216,204,136,126,radial(c,186,168,164,c0,c1,c2));
   oval(c,216,204,104,96,null,'rgba(255,255,255,.1)',3);
   star(c,216,204,88,16,null,'rgba(255,255,255,.12)');
   extraCrumbTexture(c,216,204,116,90,['#120e10aa','#5c4d4a66']);
  }else if(d==='pocky-pack'){
   for(let i=-3;i<=3;i++){
    local(c,216+i*24,218,i*.09,()=>{
     shadow(c,4,4,2,'rgba(44,24,12,.3)');
     rect(c,-8,-126,16,252,8,'#e5b466');clearSh(c);
     rect(c,-9,-128,18,168,8,lin(c,-9,-44,9,-44,c0,c1,c2));
     shine(c,-3,-62,3,48,.5,0);
    });
   }
  }else if(d==='eggtart'){
   shadow(c,18,16,5,'rgba(56,30,8,.44)');
   star(c,216,218,148,18,'#e0a448','#9e6014');clearSh(c);
   oval(c,216,218,118,114,radial(c,192,190,128,'#fff4a8',c0,c1,c2));
   for(let i=0;i<7;i++)oval(c,range(148,284),range(158,278),range(10,24),range(6,16),'rgba(78,30,4,.36)',null,0,range(0,TAU));
   shine(c,182,178,44,18,.52,-.42);
  }else if(d==='egg-roll'){
   for(let [ex,ey,ea] of [[186,210,-.48],[242,226,-.42]]){
    local(c,ex,ey,ea,()=>{
     shadow(c,10,10,3,'rgba(56,28,8,.4)');
     rect(c,-124,-34,248,68,26,lin(c,0,-34,0,34,c0,c1,c2));clearSh(c);
     oval(c,118,0,18,32,'#6b380c');oval(c,118,0,10,20,'#3b1c04');
     extraCrumbTexture(c,0,0,102,55,['#8a4c1255','#fff4c466']);
    });
   }
  }else if(d==='honey-chips'){
   for(let [cx,cy,ca] of [[178,194,-.3],[252,232,.26],[212,216,-.06]]){
    local(c,cx,cy,ca,()=>{
     shadow(c,10,10,3,'rgba(64,34,6,.36)');
     oval(c,0,0,104,88,radial(c,-26,-24,118,c0,c1,c2));clearSh(c);
     extraCrumbTexture(c,0,0,88,75,['#8f540a55','#fff8c488']);
    });
   }
  }else{
   // Round/square cookies & crackers (waffle-caramel, matcha-cookie, cheese-wafer, choco-chip, nori-senbei, cheese-cracker, almond-tuile)
   shadow(c,16,15,5,'rgba(52,28,10,.42)');
   if(d==='cheese-wafer'||d==='cheese-cracker'){
    local(c,216,216,-.08,()=>{
     rect(c,-122,-112,244,224,24,lin(c,-122,-112,122,112,c0,c1,c2));clearSh(c);
     for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)oval(c,i*42,j*38,6,6,'rgba(112,56,8,.34)');
     extraCrumbTexture(c,0,0,106,80,['#fff8c466','#b86c1455']);
    });
   }else{
    oval(c,216,216,138,132,radial(c,182,176,166,c0,c1,c2));clearSh(c);
    c.save();oval(c,216,216,136,130);c.clip();
    if(d==='waffle-caramel'){
     local(c,216,216,-.4,()=>{for(let i=-4;i<=4;i++)shape(c,[-150,i*30,150,i*30,'M',i*30,-150,i*30,150],null,'#6b380c55',3.2)});
    }else if(d==='choco-chip'||d==='matcha-cookie'){
     for(let i=0;i<14;i++)oval(c,range(118,314),range(124,308),range(9,16),range(7,13),d==='matcha-cookie'?'#fffdf6':'#3d1e10',null,0,range(0,TAU));
    }else if(d==='nori-senbei'){
     rect(c,156,226,120,126,8,'#15241b');
    }else if(d==='almond-tuile'){
     for(let i=0;i<16;i++)oval(c,range(128,304),range(134,298),18,10,'#f7e2b2','#b37c39',.8,range(0,TAU));
    }
    extraCrumbTexture(c,216,216,126,95,[c2+'66','#fff8d666']);
    c.restore();
   }
  }
  break;
 }
 case 'candyPack':{
  if(d==='marshmallow'){
   shadow(c,16,15,5,'rgba(64,38,48,.34)');
   rect(c,104,108,224,216,64,radial(c,180,156,196,c0,c1,c2));clearSh(c);
   for(let i=0;i<4;i++)shape(c,[114,158+i*38,'Q',216,142+i*38,318,158+i*38],null,'rgba(255,176,204,.32)',16);
   shine(c,170,152,58,20,.65,-.3);
  }else if(d==='plum-lollipop'){
   shadow(c,10,9,3,'rgba(52,20,24,.36)');
   rect(c,206,248,20,136,9,'#fffcf5');clearSh(c);
   ball(c,216,184,114,108,[c0,c1,c2],.82);
   oval(c,216,184,48,40,'#4a231c99');
  }else if(d==='popcorn-ball'||d==='caramel-popcorn'){
   shadow(c,16,15,5,'rgba(56,28,8,.4)');
   for(let i=0;i<22;i++){
    let a=range(0,TAU),rr=sqrt(rand())*102;
    ball(c,216+cos(a)*rr,216+sin(a)*rr,range(22,34),range(20,32),[c0,c1,c2],.26,range(0,TAU));
   }clearSh(c);
  }else if(d==='gummy-bear-bag'){
   const gb=[['#ff6b8b',154,174],['#ffd84d',278,176],['#70e8a6',168,268],['#78b8ff',266,272],['#c68cff',216,216]];
   for(let [col,bx,by] of gb){
    oval(c,bx-18,by-28,12,12,col);oval(c,bx+18,by-28,12,12,col);
    oval(c,bx,by-10,24,22,col);oval(c,bx,by+18,22,24,col);
    oval(c,bx-7,by-16,7,4,'rgba(255,255,255,.65)',null,0,-.4);
   }
  }else{
   // rainbow-skittles
   const rcols=['#ff4d6d','#ff9e2c','#ffe03b','#6be06b','#4cc9f0','#a874ff'];
   for(let i=0;i<18;i++){
    let a=range(0,TAU),rr=sqrt(rand())*108,col=rcols[i%rcols.length];
    ball(c,216+cos(a)*rr,216+sin(a)*rr,24,21,['#ffffff',col,diyShift(col,-.38)],.8);
   }
  }
  break;
 }
 case 'treasureGem':{
  if(s.dark)oval(c,216,216,170,160,radial(c,216,216,170,c0+'58',c1+'34','#00000000'));
  if(d==='pink-diamond'||d==='sapphire-prism'){
   shadow(c,18,16,5,'rgba(24,16,44,.42)');
   let gem=[126,156,306,156,348,208,216,356,84,208,'Z'];
   shape(c,gem,radial(c,192,188,186,c0,c1,c2));clearSh(c);
   extraFacetHighlight(c,[126,156,216,156,174,208,84,208,'Z'],.34);
   extraFacetHighlight(c,[174,208,258,208,216,356,'Z'],.22);
   shape(c,[216,156,306,156,348,208,258,208,'Z'],'rgba(16,12,38,.16)');
   extraSparkle(c,168,176,13,'#ffffffea');extraSparkle(c,268,244,9,'#ffffffd8');
  }else if(d==='jade-pendant'){
   shadow(c,16,15,5,'rgba(16,48,36,.42)');
   oval(c,216,218,136,136,radial(c,184,174,176,c0,c1,c2));clearSh(c);
   c.save();c.globalCompositeOperation='destination-out';oval(c,216,218,46,46,'#fff');c.restore();
   shape(c,[216,74,216,128],null,'#c93b3b',8);
   shine(c,166,156,48,18,.52,-.5);
  }else if(d==='unicorn-horn'){
   local(c,216,222,-.32,()=>{
    shadow(c,16,15,5,'rgba(44,24,62,.38)');
    let hn=[-68,136,0,-148,68,136,'Z'];
    shape(c,hn,lin(c,-48,120,48,-120,c0,c1,c2,c3));clearSh(c);
    for(let i=0;i<6;i++){let y=-84+i*36,w=14+i*9;shape(c,[-w,y,'Q',0,y+16,w,y-6],null,'rgba(255,255,255,.46)',5)}
    extraSparkle(c,0,-138,14,'#ffffffea');
   });
  }else if(d==='glow-mushroom'){
   oval(c,216,246,42,96,radial(c,206,240,86,'#f6f8ff','#b0bdd9','#647094'));
   let cap=[86,218,'C',84,96,348,96,346,218,'Q',216,248,86,218,'Z'];
   shape(c,cap,radial(c,192,138,176,c0,c1,c2));
   for(let [mx,my,mr] of [[156,154,18],[228,132,22],[284,174,15],[196,192,12]])oval(c,mx,my,mr,mr*.82,'rgba(255,255,255,.72)');
  }else if(d==='star-shell-box'){
   shadow(c,16,15,5,'rgba(18,22,48,.46)');
   let box=[84,248,'C',66,144,132,84,216,84,'C',300,84,366,144,348,248,'Q',216,356,84,248,'Z'];
   shape(c,box,radial(c,196,154,186,c0,c1,c2));clearSh(c);
   for(let i=-4;i<=4;i++){let a=i*.24;shape(c,[216,312,216+sin(a)*148,312-cos(a)*216],null,'rgba(255,255,255,.28)',3)}
   for(let i=0;i<10;i++)extraSparkle(c,range(118,314),range(118,296),range(4,11),'#ffffffea');
  }else if(d==='candy-cloud'){
   for(let [cx,cy,cr] of [[152,226,74],[282,228,72],[184,168,68],[252,172,66],[216,244,78]])ball(c,cx,cy,cr,cr*.88,[c0,c1,c2],.32);
   for(let i=0;i<10;i++)extraSparkle(c,range(108,324),range(128,286),range(4,11),'#ffffffea');
  }else if(d==='rainbow-bottle'){
   shadow(c,16,15,5,'rgba(16,18,44,.44)');
   rect(c,184,68,64,46,10,'#c4955c');
   rect(c,124,112,184,242,68,lin(c,124,112,308,354,c0,c1,c2,c3));clearSh(c);
   shine(c,162,216,16,86,.5,0);
   for(let i=0;i<12;i++)extraSparkle(c,range(148,284),range(144,322),range(4,10),'#ffffffea');
  }else if(d==='amber-brick'||d==='gold-foil-brick'||d==='glacier-block'||d==='honey-glass'){
   local(c,216,216,-.06,()=>{
    shadow(c,16,15,5,'rgba(24,18,12,.42)');
    rect(c,-126,-116,252,232,26,lin(c,-126,-116,126,116,c0,c1,c2));clearSh(c);
    c.save();rect(c,-124,-114,248,228,24,'#00000000');c.clip();
    extraFacetHighlight(c,[-126,-116,42,-116,-48,46,-126,12,'Z'],.24);
    if(d==='gold-foil-brick')dust(c,0,0,118,86,['#ffe875','#fff6b8','#f5a623'],4.6);
    else if(d==='glacier-block')extraDewDrops(c,0,0,102,10);
    shine(c,-48,-52,64,20,.46,-.32);
    c.restore();
   });
  }else if(d==='frost-crystal'||d==='sakura-pillar'){
   const shards=[[-86,256,-112,138,-40,224,c2],[-32,264,-42,84,22,232,c1],[18,266,22,62,82,234,c0],[68,256,112,126,118,256,c3]];
   for(let [x1,y1,tx,ty,x2,y2,col] of shards){
    shadow(c,10,10,3,'rgba(18,16,42,.36)');
    shape(c,[216+x1,y1,216+tx,ty,216+x2,y2,216+(x1+x2)/2,y2+68,'Z'],lin(c,216+tx,ty,216+x2,y2+68,c0,col,c2));clearSh(c);
    extraFacetHighlight(c,[216+tx,ty,216+x1*.6+x2*.4,y1-8,216+x1,y1,'Z'],.28);
   }
   if(d==='sakura-pillar')for(let [sx,sy] of [[156,184],[264,228],[216,144]])extraBlossom(c,sx,sy,18,'#ff9ec4','#fff3a8',.3);
  }else{
   // aurora-globe, star-egg, fire-opal, violet-nebula
   shadow(c,18,16,5,'rgba(14,14,38,.46)');
   oval(c,216,216,138,d==='star-egg'?152:136,radial(c,178,166,186,c0,c1,c2));clearSh(c);
   c.save();oval(c,216,216,136,d==='star-egg'?150:134);c.clip();
   oval(c,254,258,92,82,radial(c,254,258,92,c3+'99','#00000000'));
   for(let i=0;i<16;i++)extraSparkle(c,range(112,320),range(104,328),range(4,12),'#ffffffea');
   shine(c,168,148,54,24,.64,-.48);
   c.restore();
  }
  break;
 }
 case 'cuteFace':default:{
  const isDark=!!s.dark;
  if(isDark)oval(c,216,216,162,154,radial(c,216,216,162,c0+'48',c1+'30','#00000000'));
  if(d==='octopus'){
   for(let [tx,dx,ph] of [[138,-36,.5],[168,-20,-.4],[198,-6,.3],[234,6,-.3],[264,20,.4],[294,36,-.5]]){
    let p=[tx,236,'C',tx+dx*.5+sin(ph)*16,288,tx+dx-sin(ph)*16,326,tx+dx*.6,368];
    shape(c,p,null,c1,16);shape(c,p,null,'#e8ffffaa',4);
   }
  }
  if(d==='frog'){
   shadow(c,14,14,4,'rgba(24,52,22,.38)');
   oval(c,216,246,154,118,radial(c,192,224,160,'#7cc947','#3e8a26','#1c4a14'));clearSh(c);
   ball(c,156,124,38,38,[c0,c1,c2],.4);ball(c,276,124,38,38,[c0,c1,c2],.4);
  }
  if(d==='bunny'){
   for(let [ex,ea] of [[156,-.16],[276,.16]])local(c,ex,128,ea,()=>{ball(c,0,0,34,76,[c0,c1,c2],.3);oval(c,0,8,18,52,'#ffb8cb')});
  }else if(d==='bear'||d==='hamster'||d==='gummy-bear'){
   for(let ex of [132,300])ball(c,ex,132,42,40,[c0,c1,c2],d==='gummy-bear'?.75:.25);
  }else if(d==='shiba'||d==='cat'||d==='unicorn'){
   for(let [ex,sgn] of [[136,-1],[296,1]])local(c,ex,134,sgn*.18,()=>{
    shape(c,[-36,24,0,-58,36,24,'Z'],lin(c,0,-58,0,24,c0,c1,c2),'#ffffff77',1.5);
    shape(c,[-18,18,0,-32,18,18,'Z'],'#ffb6c8');
   });
   if(d==='unicorn')shape(c,[200,116,216,42,232,116,'Z'],lin(c,200,116,232,42,'#ffdf59','#fff9cc','#f5a623'));
  }else if(d==='pig'){
   for(let [ex,ea] of [[126,-.5],[306,.5]])local(c,ex,142,ea,()=>oval(c,0,0,36,26,radial(c,0,-8,38,c0,c1,c2)));
  }else if(d==='seal'||d==='penguin'||d==='turtle'){
   for(let sgn of [-1,1])oval(c,216+sgn*126,268,38,24,c2,null,0,sgn*.4);
  }
  if(d==='hedgehog'){
   star(c,216,204,154,18,c3,c2);
  }
  if(d==='turtle'){
   ball(c,216,226,132,124,[c0,c1,c2],.26);
   shape(c,[172,188,260,188,284,228,260,268,172,268,148,228,'Z'],null,'#2f592244',4);
  }else if(d==='gummy-bear'){
   ball(c,216,246,118,108,[c0,c1,c2],.72);
   ball(c,216,174,108,88,[c0,c1,c2],.85);
   for(let fx of [146,286])ball(c,fx,328,34,26,[c0,c1,c2],.6);
  }else{
   ball(c,216,222,126,112,[c0,c1,c2],isDark?.55:.28);
  }
  if(d==='penguin'){
   oval(c,216,242,92,82,'#fffdf9');oval(c,184,196,42,42,'#fffdf9');oval(c,248,196,42,42,'#fffdf9');
   shape(c,[198,214,234,214,216,238,'Z'],'#ffb833');
  }else if(d==='pig'){
   oval(c,216,238,44,30,'#ff94ad','#d95b7a',2);oval(c,202,238,6,9,'#9c2f4a');oval(c,230,238,6,9,'#9c2f4a');
  }else if(d==='shiba'||d==='bear'){
   oval(c,216,242,56,42,'#fff9f0');oval(c,216,226,13,9,'#2b1d18');
  }else{
   shape(c,[206,226,'Q',216,236,226,226],null,'#3b242c',3);
  }
  // Glossy kawaii eyes & rosy cheeks
  const ey=d==='frog'?124:d==='gummy-bear'?166:202;
  const ex=d==='frog'?60:46;
  for(let sgn of [-1,1]){
   oval(c,216+sgn*ex,ey,11.5,12.5,'#1e1626');
   oval(c,216+sgn*ex-3.2,ey-4.2,4,4,'#ffffff');
   oval(c,216+sgn*ex+3.2,ey+3.6,1.8,1.8,'rgba(255,255,255,.76)');
   if(d!=='frog')oval(c,216+sgn*74,ey+24,18,10,'#ff94b477');
  }
  break;
 }
 }
 return s.texture||10;
}

function locateExtraRegions(id){
 const s=extraMeta[id];
 if(!s||!zones)return;
 const n=s.zoneCount||0;
 if(s.zoneStyle==='pearls'){
  const count=max(6,n||14);
  zone(216,216,18);
  const r1=min(6,count-1);
  for(let i=0;i<r1;i++){let a=TAU*i/r1;zone(216+cos(a)*46,216+sin(a)*42,18)}
  const r2=count-1-r1;
  for(let i=0;i<r2;i++){let a=TAU*i/r2+.2;zone(216+cos(a)*86,216+sin(a)*78,18)}
 }else if(s.zoneStyle==='cluster'){
  if(s.decor==='twin-cherry'){zone(160,262,56);zone(272,262,56)}
  else if(s.decor==='durian-lobes'){zone(156,222,58);zone(276,228,58);zone(216,178,58)}
  else if(s.decor==='muscat-cluster'){for(let [gx,gy] of [[178,158],[254,158],[144,216],[216,216],[288,216],[180,276],[252,276],[216,326]])zone(gx,gy,40)}
  else if(s.decor==='dango'){for(let i=0;i<3;i++){let o=-88+i*88;zone(216-sin(-.62)*o,216+cos(-.62)*o,46)}}
  else if(s.decor==='gummy-bear-bag'){for(let [bx,by] of [[154,174],[278,176],[168,268],[266,272],[216,216]])zone(bx,by,34)}
  else{
   const count=max(2,n||6);
   for(let i=0;i<min(6,count-1);i++){let a=TAU*i/min(6,count-1);zone(216+sin(a)*92,216-cos(a)*86,42)}
   zone(216,216,44);
  }
 }else if(s.zoneStyle==='grid'){
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)zone(126+i*60,126+j*60,26);
 }else if(s.zoneStyle==='ice'){
  const pts=[[102,294],[152,338],[226,348],[296,326],[334,256],[324,174]];
  for(let [ix,iy] of pts){zone(ix,iy,26,24);if(zones.length)zones[zones.length-1].kind='ice'}
  zone(216,214,68,62);
 }else if(s.zoneStyle==='center'){
  zone(216,218,72,66);
 }
}

function drawExtraInterior(id){
 const s=extraMeta[id];
 const a=layer(1,S,S,true),c=a.c;
 const pal=(s&&s.innerColors)||['#fff4db','#f1d6ad','#9f744a'];
 c.fillStyle=radial(c,184,154,230,...pal);c.fillRect(0,0,S,S);
 if(s){
  if(s.fill2){
   // Lush dual-tone marbled slime swirl
   const cB='#'+s.fill2,cA='#'+s.fill;
   for(let i=0;i<7;i++){
    let y=64+i*54;
    shape(c,[24,y,'C',144,y-48,268,y+52,408,y-24],null,i%2?cB+'cc':cA+'bb',28);
   }
   for(let i=0;i<5;i++){
    let y=88+i*66;
    shape(c,[32,y,'Q',216,y+(i%2?42:-38),400,y+12],null,'rgba(255,255,255,.22)',10);
   }
  }else{
   for(let i=0;i<6;i++)shape(c,[74,116+i*40,'Q',216,148+i*34,358,108+i*42],null,i%2?'#ffffff44':'#00000018',12);
  }
  if(s.sparkles){
   dust(c,216,216,158,160,['#7ef6ff','#ff9ed8','#e3c4ff','#fff8bd'],3.4);
   for(let i=0;i<22;i++)extraSparkle(c,range(88,344),range(96,336),range(5,14),pick(['#ffffffea','#a8ffffdd','#ffc8ebdd']));
  }else if(s.shape==='treasureGem'||s.shape==='crystalCluster'||s.hit==='crystal'){
   for(let i=0;i<10;i++)extraFacetHighlight(c,[range(40,340),range(40,340),range(120,390),range(60,360),range(80,320),range(180,400),'Z'],.14);
   dust(c,216,216,158,130,[pal[0],pal[2],'#ffffff88'],3.1);
  }else if(s.shape==='snackBiscuit'||s.shape==='layeredBrick'){
   for(let i=0;i<5;i++)shape(c,[42,96+i*64,'Q',216,120+i*56,390,88+i*66],null,'rgba(255,244,218,.18)',14);
   extraCrumbTexture(c,216,216,156,220,[pal[0],pal[2],'rgba(92,48,14,.28)']);
  }else if(s.zoneStyle==='pearls'||s.mode==='ramune'){
   for(let i=0;i<72;i++){let bx=range(64,368),by=range(64,368),br=range(2,8);oval(c,bx,by,br,br,'#ffffff3a','#ffffff99',.8)}
  }else{
   dust(c,216,216,156,180,[pal[0],pal[2],'#ffffff88'],2.6);
  }
 }
 const d=roughen(a,s&&s.sparkles?7:18,.75,true);
 if(a.el.dispose)a.el.dispose();
 return d;
}

function renderCustomPreview(canvas,cfg={}){
 if(!canvas||!canvas.getContext)return;
 const c=canvas.getContext('2d'),w=canvas.width||320,h=canvas.height||320,sc=min(w,h)/S;
 const prevSeed=seed,prevD=D,tempId=9999,prevMeta=extraMeta[tempId];
 seed=7731;D=1;
 try{
  const sHex=diyHex(cfg.shellHex,'f2c98e'),fHex=diyHex(cfg.fillHex,'ff8db0'),f2Hex=cfg.fillHex2?diyHex(cfg.fillHex2,''):'';
  const [shapeName,decor]=customShapeSpec(cfg.shapeKey||'round');
  const sh=customShellSpec(cfg.shellStyle||'wax');
  const dark=!!cfg.dark,sparkles=!!cfg.sparkles,bagged=!!cfg.bagged;
  extraMeta[tempId]={
   id:tempId,series:'diy',shape:shapeName,decor,shellStyle:cfg.shellStyle||'wax',
   fill:fHex,fill2:f2Hex,shellHex:sHex,dark,sparkles,bagged,
   colors:[diyShift(sHex,.34),'#'+sHex,diyShift(sHex,-.34),f2Hex?'#'+f2Hex:diyShift(sHex,-.48)],
   innerColors:[diyShift(fHex,.3),'#'+fHex,f2Hex?'#'+f2Hex:diyShift(fHex,-.32)],
   texture:sh.texture
  };
  c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  // Warm studio or dark bioluminescent preview backdrop
  c.fillStyle=dark?radial(c,w*.5,h*.46,w*.72,'#263452','#151c2e','#0e1320'):radial(c,w*.42,h*.36,w*.76,'#f6ece0','#e8d5bf','#d4bc9f');
  c.fillRect(0,0,w,h);
  c.scale(sc,sc);
  // Draw shell onto scratch canvas so photo shellImg masks cleanly with source-atop
  if(typeof makeCanvas==='function'){
   const tmp=layer(1);
   drawExtraFood(tmp.c,c,tempId);
   if(cfg.shellImg){
    tmp.c.save();tmp.c.globalCompositeOperation='source-atop';
    tmp.c.drawImage(cfg.shellImg,0,0,S,S);
    tmp.c.fillStyle=radial(tmp.c,156,142,240,'rgba(255,250,235,.18)','rgba(255,255,255,0)','rgba(28,14,8,.26)');
    tmp.c.fillRect(0,0,S,S);
    tmp.c.restore();
   }
   c.drawImage(tmp.el,0,0,S,S);
   if(tmp.el.dispose)tmp.el.dispose();
  }else{
   drawExtraFood(c,c,tempId);
  }
  // Dual-tone inner slime peek badge bottom-right so players preview shell + inner simultaneously
  const px=312,py=308,pr=56;
  shadow(c,8,8,2,'rgba(22,12,8,.34)');
  oval(c,px,py,pr+5,pr+5,dark?'#202a40':'#fffaf2');clearSh(c);
  c.save();oval(c,px,py,pr,pr,'#'+fHex);c.clip();
  if(cfg.innerImg){
   c.drawImage(cfg.innerImg,px-pr,py-pr,pr*2,pr*2);
  }else{
   c.fillStyle=radial(c,px-16,py-16,pr*1.5,diyShift(fHex,.3),'#'+fHex,f2Hex?'#'+f2Hex:diyShift(fHex,-.32));
   c.fillRect(px-pr,py-pr,pr*2,pr*2);
   if(f2Hex){
    for(let i=-1;i<=1;i++)shape(c,[px-pr,py+i*22,'Q',px,py+i*22+(i%2?20:-18),px+pr,py+i*22-6],null,'#'+f2Hex+'dd',18);
   }
  }
  shine(c,px-18,py-20,22,10,.55,-.55);
  c.restore();
  // Translucent pouch hint + thread when bagged
  if(bagged){
   rect(c,32,32,368,368,26,'rgba(255,255,255,.06)','rgba(255,255,255,.68)',3);
   if(typeof drawSealThread==='function'&&cfg.thread&&cfg.thread!=='none')drawSealThread(c,cfg.thread);
  }
  if(sparkles)for(let [kx,ky,kr] of [[104,108,11],[328,118,9],[112,318,8],[266,94,7]])extraSparkle(c,kx,ky,kr,'#ffffffea');
  c.restore();
 }finally{
  seed=prevSeed;D=prevD;
  if(prevMeta)extraMeta[tempId]=prevMeta;else delete extraMeta[tempId];
 }
}
