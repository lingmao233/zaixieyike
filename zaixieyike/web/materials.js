// Mode, breaking sound, motion sound, yield time (ms), contact radius,
// permanent displacement, spring compliance, lateral flow, guidance.
const recipes=[
 ['egg','shell','yolk',178,56,.25,.36,1,'沿裂缝挤，把流心推开'],
 ['bar','snap','cream',134,44,.43,.38,.34,'试试双指向中间挤'],
 ['bun','foam','bread',210,67,.43,.95,.12,'按扁面包，松开看它慢慢鼓起来'],
 ['fried','puff','slime',238,50,.38,.58,1.25,'顺着蛋白推开蛋黄'],
 ['icing','snap','bread',189,42,.47,.66,.24,'压扁面包圈，揉开开心果馅'],
 ['spiral','flake','crumb',170,47,.29,.52,.19,'沿着酥皮的纹路慢慢揉'],
 ['sticks','milk','cream',161,44,.65,.81,.39,'把牛乳棒揉成一团'],
 ['milk','milk','stretch',136,72,.67,1.05,.08,'双指合拢，再慢慢拉出奶丝'],
 ['cake','mochi','stretch',195,62,.84,.99,0,'拉开年糕，看看红豆被带到哪里'],
 ['coconut','milk','cream',157,36,.53,.94,.17,'把椰奶小方推到一起'],
 ['curd','squish','slime',178,50,.65,.91,.62,'把奶香揉进豆腐里'],
 ['dumplings','mochi','stretch',195,47,.65,1.18,0,'捏住两边，慢慢拉长'],
 ['citrus','citrus','juice',201,48,.41,.72,1.5,'顺着橘瓣挤出果汁'],
 ['apple','bite','juice',170,37,.23,.51,.66,'向外掰开苹果片'],
 ['potato','peel','syrup',190,53,.33,.54,.33,'双指慢慢拉出糖丝'],
 ['rice','squish','stretch',174,45,.64,.84,.41,'把芒果揉进糯米里'],
 ['halves','fruit','juice',235,56,.59,.82,1.02,'把两瓣黄桃向中间推'],
 ['nuts','nut','crumb',205,51,.08,.29,0,'按住拖动，或用双指捏'],
 ['tea','pop','tea',105,23,.29,.67,.68,'找到下一颗珍珠'],
 ['wine','puff','tea',181,34,.34,.69,.74,'把圆子和酒酿揉在一起'],
 ['soup','squish','slime',163,58,.57,.92,.85,'沿袋子推开浓汤'],
 ['root','bite','crumb',160,29,.2,.38,0,'沿着藕孔把藕片掰开'],
 ['paw','mochi','bread',120,42,.04,1.34,0,'松开肉垫，看看它弹回来'],
 ['mint','snap','cream',165,49,.46,.49,.26,'试试双指向中间挤'],
 ['crab','carapace','honey',322,49,.48,.57,.52,'把蟹黄和蟹膏揉在一起'],
 ['snow','ice','fizz',362,61,.21,.61,1.45,'听，冰壳炸开了'],
 ['palm','flake','crumb',257,47,.16,.46,0,'两边的酥皮，分开捏'],
 ['boba','pop','tea',155,18,.025,.31,.32,'一颗一颗，按到爆开'],
 ['berries','fruit','juice',278,45,.4,.64,1.01,'把蓝莓果酱揉开'],
 ['honey','puff','honey',270,27,.07,.42,.55,'揉出桂花蜜'],
 ['scallop','pearl','juice',315,42,.26,.36,.84,'沿贝壳的纹路揉开'],
 ['peach','fruit','juice',318,57,.56,.89,1.11,'慢慢拉开，再把桃泥揉回来'],
 ['chicken','crisp','cream',170,56,.34,.52,.92,'蛋黄酱挤出来了'],
 ['tanghulu','snap','juice',155,46,.32,.46,.95,'两串一起往上捏'],
 ['melon','ice','juice',175,50,.28,.55,1.08,'再捏开冰镇西瓜'],
 ['lotus','flake','crumb',165,48,.18,.42,0,'搓成一桌酥皮'],
 ['ikura','pop','juice',110,20,.14,.40,.82,'换双指，连着爆'],
 ['cornrib','bite','squish',175,46,.42,.62,.64,'排骨也能捏'],
 ['taro','flake','syrup',165,54,.62,.96,.38,'看看芋泥能拉多长'],
 ['ramune','ice','sparkle',150,56,.25,.78,1.25,'听，气泡还在响'],
 ['camera','wax','crumb',165,48,.16,.38,0,'再捏两只猫耳'],
 ['jelly','jelly','slime',135,60,.12,1.25,0,'你最想捏哪一个？']
].map(([mode,hit,rub,delay,radius,memory,flex,flow,tip])=>({mode,hit,rub,delay,radius,memory,flex,flow,tip}));
let zones=null;
function zone(x,y,r,rY=r){
 if(zones)zones.push({x,y,r,rY,burst:false})
}
function locateRegions(id){
 if(id>=42&&typeof locateExtraRegions==='function'){locateExtraRegions(id);return}
 if(id===3)zone(213,211,66,55);
 if(id===17)for(let p of [[216,141],[144,280],[288,280]])zone(p[0],p[1],61,63);
 if(id===16)for(let x of [140,292])zone(x,217,79,113);
 if(id===30)zone(216,242,46,44);
 if(id===24)zone(216,214,91,81);
 if(id===1)for(let i of [-61,61])for(let j of [-84,0,84])zone(216+i-.069*j,218+j+.069*i,56,38);
 if(id===9)for(let i of [-93,0,93])for(let j of [-91,0,91])zone(216+i,218+j,44,44);
 if(id===6)for(let i of [-93,0,93])zone(216+i,218,45,133);
 if(id===22){for(let i=0;i<4;i++)zone(98+i*78,i===0||i===3?156:114,32,46);zone(216,272,94,66)}
 if(id===12)ring(null,216,216,76,11,(x,y)=>zone(x,y,42,45));
 if(id===33)for(let [x,y] of tanghuluBerries)zone(x,y,44,42);
 if(id===34)for(let [x,y,r,rY] of melonIceCubes){zone(x,y,r,rY);if(zones&&zones.length)zones[zones.length-1].kind='ice'}
 if(id===35){ring(null,216,218,108,10,(x,y)=>zone(x,y,36,36));zone(216,218,40,40)}
 if(id===36)for(let [x,y] of ikuraPearls)zone(x,y,18);
 if(id===37)for(let [x,y,r,rY] of cornribZones)zone(x,y,r,rY);
 if(id===40)for(let cz of cameraZones){zone(cz.x,cz.y,cz.r,cz.rY);if(zones&&zones.length)zones[zones.length-1].kind=cz.kind}
}
function snowflake(c){
 c.save();c.lineJoin=c.lineCap='round';
 ring(c,216,216,153,6,(x,y,a)=>local(c,216,216,a,()=>{
 let p=[0,0,0,-146,'M',-30,-121,0,-89,30,-121,'M',-45,-93,0,-55,45,-93];
 shadow(c,8,10,5);shape(c,p,null,'#386e8b',29);clearSh(c);
 for(let [w,col] of [[27,'#cae8fa'],[23,'#88c5de'],[14,'#d9f6ff'],[10,'#9bcdda'],[3,'#fff']])shape(c,p,null,col,w);
 for(let i=0;i<160;i++)chip(c,range(-11,11),range(-154,-6),range(1,3),pick(['#fcffff','#75a6be','#c4edff']))
 }));
 ball(c,216,216,38,38,['#f4feff','#9df0ff','#3791b4'],1);
 for(let j=0;j<41;j++){let a=TAU*rand(),r=range(122,163);oval(c,216+cos(a)*r,216+sin(a)*r,4,4,'#94d9ea66','#edffff',1.3)}
 c.restore()
}
// Fixed cross sections are exposed by wear. The moving filling is a separate layer.
function interior(id){
 if(id>=42&&typeof drawExtraInterior==='function')return drawExtraInterior(id);
 let a=layer(1,S,S,true),c=a.c;
 let palettes={
 3:['#fff4d5','#ffe6ad','#d9902c'],16:['#ffc849','#ffaf37','#c3750f'],
 18:['#d18a5a','#b3704a','#743d23'],19:['#fff2ca','#ffcd73','#dc943e'],
 27:['#ebc693','#cb8b51','#70432c'],28:['#b174af','#894194','#472753'],
 29:['#fff7d9','#ffd176','#c8874d'],
 0:['#fffef2','#fff8e7','#e7d9bd','#847964'],1:['#fffdf1','#fff4dd','#c7afa4'],2:['#fff1ad','#ffdc89','#b2752a'],
 4:['#edf2ac','#b6c761','#866332'],5:['#fff9dd','#ffe0a3','#bd7532'],12:['#fff4ac','#ffc54d','#c5660b'],
 13:['#fffdea','#f3e5ae','#c0cb6e'],14:['#ffe184','#f6a332','#984318'],21:['#ffdda1','#e59a4e','#ae3914'],
 23:['#b5f2d8','#79d2ba','#346f60'],24:['#ffe5a2','#ed9041','#a63212'],26:['#fffada','#f5d394','#99652e'],
 30:['#fff5ef','#e79aba','#985279'],31:['#fff2d5','#ffadb0','#d66066'],
 32:['#fffdf0','#ffe8a3','#e0aa3a','#9e6a1d'],
 33:['#ffd9d4','#ea4350','#9e1522'],
 34:['#ffb8bd','#f0404c','#961420'],
 35:['#fff2f5','#e4b5c6','#b8758f'],
 36:['#fff0d4','#ff9d3b','#d64e12'],
 37:['#fff0a8','#ebb436','#a14a16'],
 38:['#f3e6ff','#c59ce8','#7845b5'],
 39:['#f0fdff','#a5ecff','#4bbce6'],
 40:['#43266b','#221540','#100b26'],
 41:['#ecffff','#7af3f7','#9a88ff','#462d8f']
 };
 let pal=palettes[id]||['#fff4db','#f1d6ad','#9f744a'];
 c.fillStyle=radial(c,183,154,228,...pal);c.fillRect(0,0,S,S);
 if(id===17)for(let z of zones)ball(c,z.x,z.y,64,67,['#fff1b8','#efd181','#da9c39','#85511c']);
 if([2,5,14,26,35].includes(id)){
 const cols=id===35?['#fff5f8a6','#b9738c48','#f2ccd980','#7d425a30']:['#8d480647','#fffadc91','#6e410828','#fffdc34d'];
 const ax=id===14?5:1.4,useEl=typeof c.ellipse==='function',ca=cos(-.62),sa=sin(-.62);
 const count=2200,per=count/cols.length;
 if(useEl){
  for(let ci=0;ci<cols.length;ci++){
   c.fillStyle=cols[ci];c.beginPath();
   for(let i=0;i<per;i++){
    let x=range(48,380),y=range(63,375),r=range(.5,2.2),rx=r*ax;
    c.moveTo(x+rx*ca,y+rx*sa);c.ellipse(x,y,rx,r,-.62,0,TAU)
   }
   c.fill()
  }
 }else{
  for(let i=0;i<count;i++){
   let x=range(48,380),y=range(63,375),r=range(.5,2.2),rx=r*ax;
   c.fillStyle=cols[i&3];c.fillRect(x-rx*.7,y-r*.7,rx*1.4,r*1.4)
  }
 }
 }
 if(id===32){
  for(let i=0;i<5;i++)shape(c,[74,124+i*48,'Q',216,154+i*42,356,118+i*52],null,i%2?'#fffef288':'#d99c2838',16);
  dust(c,216,216,155,220,['#fff5cc','#d48e24','#a65812'],2.1);
 }
 if(id===33)for(let [x,y] of tanghuluBerries){
  oval(c,x,y,48,45,radial(c,x-12,y-14,54,'#ffd6cf','#e64250','#8c101d'));
  dust(c,x,y,32,26,['#fff0ca','#8a0e1a','#ff9a9a'],1.8);
 }
 if(id===34){
  for(let i=0;i<90;i++)oval(c,range(96,336),range(118,320),range(2,7),range(1,3),pick(['#d9f8ff55','#ffffff4a','#9e101c44']),null,0,range(0,TAU));
  dust(c,216,246,120,110,['#e6fbff','#ffd4d8','#76121b'],2.6);
 }
 if(id===36){
  for(let i=0;i<320;i++)oval(c,range(94,338),range(102,326),6.4,3.4,pick(['#fffefa','#f4ede0']),null,0,range(0,TAU));
  c.fillStyle=radial(c,216,214,132,'#ff8a2488','#f0561255','#ffbb5c22');c.fillRect(0,0,S,S);
  dust(c,216,214,108,85,['#ffd080','#e04a0b'],3.8);
 }
 if(id===37){
  for(let i=0;i<5;i++)shape(c,[88,136+i*44,'Q',216,162+i*36,348,128+i*48],null,i%2?'#ffe68055':'#8c300855',14);
  dust(c,216,216,148,160,['#ffde5c','#7a2c0c','#fff5ca'],2.8);
 }
 if(id===38){
  for(let i=0;i<8;i++)shape(c,[74,108+i*34,'Q',216,146+i*28,358,104+i*36],null,i%2?'#fff6ff66':'#5e309455',12);
  dust(c,216,216,148,120,['#fffaff','#9662cc','#5a2e8c'],3.2);
 }
 if(id===39){
  for(let i=0;i<110;i++){let bx=range(58,374),by=range(64,368),br=range(1.6,7.2);oval(c,bx,by,br,br,'#ffffff4a','#ffffffaa',.8)}
 }
 if(id===40){
  oval(c,152,164,120,120,radial(c,152,164,120,'#ff88d488','#c86eff44','#40206800'));
  oval(c,274,252,126,126,radial(c,274,252,126,'#7af7ff88','#8f86ff44','#20154200'));
  dust(c,216,216,158,190,['#7af6ff','#ff9ed8','#e3c4ff','#fff8bd'],3.6);
  for(let i=0;i<28;i++)star(c,range(88,344),range(96,336),range(5,16),4,pick(['#ffffffea','#a8ffffdd','#ffc4eadd','#e0bdffdd']));
 }
 if(id===41){
  oval(c,216,204,148,148,radial(c,216,204,148,'#f2ffffdd','#7ef7f588','#a888ff55','#40288000'));
  for(let i=0;i<60;i++)oval(c,range(108,324),range(102,334),range(2,8),range(2,8),pick(['#e8ffff88','#a4ffff66','#d4a8ff77']));
  for(let i=0;i<14;i++)star(c,range(116,316),range(112,306),range(4,12),4,'#ffffffdd');
 }
 if(id===28)for(let z of zones){
 oval(c,z.x,z.y,56,53,radial(c,z.x-15,z.y-18,63,'#df9bda','#8b459e','#44265d'));
 dust(c,z.x,z.y,45,46,['#4c2458','#d281d9'],1.7)
 }
 if(id===24)dust(c,216,212,95,365,['#e3480c','#ff954b','#ffdb82'],4);
 if(id===1||id===23)dust(c,216,216,165,320,['#956851','#694738'],1.6);
 let d=roughen(a,[33,34,36,39,40,41].includes(id)?8:id===0?17:24,.75,true);
 if(a.el.dispose)a.el.dispose();return d
}
