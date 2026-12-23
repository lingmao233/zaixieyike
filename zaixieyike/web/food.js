// Title, imprint, English, seal, initial gesture, filling colour. Response profiles are in materials.js.
const items=[
['流心咸鸭蛋','咸鸭蛋','SALTED EGG','流心','捏裂青壳，挤出咸蛋黄','ff7513'],
['海盐薄巧','海盐薄巧','SEA SALT','薄脆','按住拖动，或用双指捏','ffeacf'],
['黄油菠萝包','菠萝包','BUTTER BUN','酥皮','轻轻压扁面包，揉开酥皮','ffc851'],
['爆浆荷包蛋','荷包蛋','FRIED EGG','爆浆','按住蛋黄，慢慢推开','ff9b04'],
['开心果巧克力圈','开心果圈','PISTACHIO','脆皮','沿着巧克力圈捏碎','bacc72'],
['蜜糖奶油酥','奶油酥','CREAM PUFF','奶香','按开层层酥皮','ffdc8a'],
['牛乳棒','牛乳棒','MILK BAR','奶香','一根一根压开','fff6df'],
['纯牛奶砖','纯牛奶','PURE MILK','软糯','用两指拉出奶丝','fffcf1'],
['红豆年糕','红豆年糕','RED BEAN','软糯','慢慢拉开年糕','ce797e'],
['椰奶小方','椰奶小方','COCONUT','椰香','一块一块揉开','fff8e2'],
['牛奶豆腐','牛奶豆腐','MILK TOFU','奶香','按住豆腐，揉出奶香','fff2cf'],
['白玉团子','白玉团子','MOCHI','糯米','把团子揉到一起','eed8b4'],
['爆汁蜜橘','蜜橘','MANDARIN','爆汁','捏破橘皮，挤出橙汁','ff8a02'],
['青苹果片','青苹果片','GREEN APPLE','清甜','从果核向外揉开','b3d865'],
['爆浆烤红薯','烤红薯','SWEET POTATO','糖心','扒开焦皮，挤出糖蜜','ed8316'],
['芒果糯米饭','芒果糯米饭','MANGO RICE','香糯','把芒果揉进糯米饭','ffb708'],
['黄桃罐头','黄桃','PEACH','糖水','双指推开两瓣黄桃','ffb53a'],
['糖炒栗子','糖炒栗子','CHESTNUT','香甜','一颗一颗挤出栗仁','eab864'],
['焦糖珍珠奶茶','珍珠奶茶','MILK TEA','焦糖','把珍珠一颗颗按碎','c28354'],
['桂花酒酿','桂花酒酿','OSMANTHUS','微醺','压开圆子，揉出桂花香','fbc46e'],
['玉米浓汤','玉米浓汤','CORN SOUP','香浓','捏破玉米粒','ffd143'],
['香辣藕片','香辣藕片','LOTUS ROOT','香辣','沿着藕孔压碎','d2440d'],
['草莓猫爪','草莓猫爪','BERRY PAW','软糯','按按粉色肉垫','ff88a0'],
['薄荷生巧','薄荷生巧','MINT CHOCO','薄荷','压开可可，拌入薄荷','61cbb1'],
['爆浆大闸蟹','大闸蟹','GOLDEN ROE','满黄','按住蟹盖','f58628'],
['碳酸雪花','碳酸雪花','SNOW FIZZ','冰爽','按住中间的冰壳','8ddff7'],
['千层蝴蝶酥','蝴蝶酥','PALMIER','千层','两边的酥皮，分开捏','edb165'],
['爆珠奶茶杯','奶茶杯','BOBA TEA','爆珠','一颗一颗，按到爆开','b77449'],
['爆浆蓝莓','蓝莓','BLUEBERRY','爆浆','捏破蓝莓皮','994eae'],
['桂花脆圆盏','桂花脆圆','OSMANTHUS','酥脆','先按中间那颗','f8a142'],
['珍珠扇贝','珍珠扇贝','SCALLOP','珍珠','按住贝壳里的珍珠','eb6893'],
['蜜汁水蜜桃','水蜜桃','WHITE PEACH','蜜汁','挤出蜜桃果浆','f77288'],
['美乃滋炸鸡腿','炸鸡腿','FRIED CHICKEN','爆浆','猜猜哪款最脆？','f4cc4d'],
['冰糖葫芦','冰糖葫芦','TANGHULU','糖衣','从下面这颗开始','d62934'],
['冰镇西瓜','西瓜','WATERMELON','冰壳','先敲掉一小块冰','ec404a'],
['莲花酥','莲花酥','LOTUS PASTRY','纯脆','拆袋，听花瓣裂开','d493a6'],
['鲑鱼籽寿司','鲑鱼籽','IKURA SUSHI','爆珠','鱼籽能一颗颗捏爆','f56b1c'],
['玉米排骨','玉米排骨','CORN & RIB','脆皮','捏一排玉米粒','ebb436'],
['芋泥冰三明治','芋泥三明治','TARO WAFFLE','拉丝','捏住两头，拉开芋泥','a984d9'],
['弹珠汽水','弹珠汽水','RAMUNE','碳酸','按压弹珠，听气泡响','7fd8f5'],
['猫耳相机','猫耳相机','CAT CAMERA','纯脆','按一下镜头','b8a4eb'],
['果冻水母','果冻水母','GLOW JELLY','夜光','把这团光拉开','7af3f7']
];
const wave2Tags = { 24:'爆浆', 25:'碳酸', 26:'纯脆', 27:'爆珠', 28:'爆浆', 29:'脆皮', 30:'纯脆', 31:'爆浆', 32:'爆浆', 33:'糖衣', 34:'冰壳', 35:'纯脆', 36:'爆珠', 37:'脆皮', 38:'拉丝', 39:'碳酸', 40:'纯脆', 41:'夜光' };
const noPouch = new Set([26, 32, 33, 36, 38, 40, 41]);
const unbaggable = new Set([35]);
const darkItems = new Set([41]);
const wave2Order = [32,33,34,35,36,37,38,39,40,41, 24,25,26,27,28,29,30,31];
const tanghuluBerries = [
 [158,120],[158,214],[158,308],
 [274,120],[274,214],[274,308]
];
const melonIceCubes = [
 [94,296,26,23,-.34],[138,342,24,21,.22],[196,364,22,19,-.15],
 [264,356,25,21,.36],[326,318,27,23,-.26],[344,264,22,20,.42]
];
const ikuraPearls = (()=>{
 let pts=[[216,214]];
 for(let i=0;i<6;i++){let a=i*TAU/6-.25;pts.push([216+cos(a)*36,214+sin(a)*34])}
 for(let i=0;i<12;i++){let a=i*TAU/12+.05;pts.push([216+cos(a)*71,214+sin(a)*67])}
 for(let i=0;i<6;i++){let a=i*TAU/6+.26;pts.push([216+cos(a)*99,214+sin(a)*92])}
 return pts;
})();
const cornribZones = [
 [152,150,42,36],[172,216,44,38],[194,274,40,34],
 [266,158,44,38],[284,224,48,40],[266,288,44,34]
];
const cameraZones = [
 {x:216,y:236,r:74,rY:74,kind:'lens'},
 {x:138,y:112,r:40,rY:36,kind:'ear'},
 {x:294,y:112,r:40,rY:36,kind:'ear'}
];
const cream=['#fffcf2','#fffdf5','#e7e0d1','#b4a596','#6b5643'],gold=['#fff1a7','#ffbf34','#db7809','#82420c','#482708'],brown=['#b9826b','#733820','#462016','#250e09','#170908'],milk=['#fffefa','#f5f4ed','#e1dcd3','#a49b93','#706556'];
function ball(c,x,y,rx,ry,colors,spec=.25,t=0){
 local(c,x,y,t,()=>{
 c.scale(rx,ry);let g=grad(c.createRadialGradient(-.39,-.48,0,-.14,-.23,1.29),colors);
 shadow(c,min(11,rx*.21),min(10,rx*.19),min(4,rx*.085));
 oval(c,0,0,1,1,g);clearSh(c);
 oval(c,.34,.36,.52,.44,radial(c,.34,.36,.52,'rgba(255,244,218,.08)','rgba(255,255,255,0)'));
 oval(c,0,0,1,1,null,'rgba(32,16,8,.08)',min(.045,1.2/max(rx,ry)));
 shine(c,-.37,-.51,.39,.145,spec);shine(c,.71,-.22,.12,.29,spec*.56,.3)
 })
}
function block(c,x,y,w,h,r,col){
 shadow(c,7,8,3);rect(c,x,y,w,h,r,lin(c,x,y,x+w*.18,y+h,...col));clearSh(c);
 for(let i=0;i<12;i++)rect(c,x+i*.5,y+i*.5,w-i,h-i,r*.8,null,lin(c,x,y,x+w*.6,y+h,'#ffffff24','#ffffff03','#30150018'),1.3)
}
function ring(c,x,y,r,n,fn){for(let i=0;i<n;i++){let a=TAU*i/n;fn(x+sin(a)*r,y-cos(a)*r,a,i)}}
function leaf(c,x,y,a){
 local(c,x,y,a,()=>{
 shadow(c,7,6,2);shape(c,[0,0,'Q',38,-32,92,0,'Q',46,32,0,0],lin(c,34,-14,42,16,'#37481b','#92af46','#375714','#152911'));clearSh(c);
 shape(c,[0,1,'Q',49,-4,90,0],null,'#e4ec9192',1.5);
 for(let i=1;i<=4;i++){
  let vx=i*17,vl=8+sin(i*.7)*7;
  shape(c,[vx,0,'Q',vx+5,-vl*.5,vx+10,-vl,'M',vx,0,'Q',vx+5,vl*.5,vx+10,vl],null,'#e4ec9158',.85);
 }
 })
}
function dust(c,x,y,r,n,colors,size=4){
 c.save();shadow(c,2,2,1);
 for(let j=0;j<n;j++){let t=range(0,TAU),d=r*sqrt(rand());chip(c,x+d*cos(t),y+d*sin(t),range(.6,size),pick(colors))}
 c.restore()
}
function star(c,x,y,r,n,f,s){
 let p=[];ring(c,x,y,r,n*2,(u,v,a,i)=>p.push(x+(u-x)*(i%2?.48:1),y+(v-y)*(i%2?.48:1)));p.push('Z');shape(c,p,f,s,2)
}
function pastry(c,x,y,r,dir){
 ball(c,x,y,r,r,['#ffefad','#ebb567','#b97226','#844111','#411c00']);
 let p=[];
 for(let i=0;i<650;i++){let a=i*.065,d=r*(.013+i/680);p.push(x+dir*sin(a)*d,y+cos(a)*d+max(0,cos(a))**4*d*.35)}
 for(let [w,col] of [[12,'#723615'],[10,'#ca802f'],[7,'#efb967'],[4,'#ba7227'],[1.5,'#ffe79c']])shape(c,p,null,col,w);
 dust(c,x,y,r,340,['#823905','#fff2bc','#e09631'],2.3);
 for(let i=0;i<22;i++){let a=range(0,TAU),d=r*sqrt(rand())*.9;oval(c,x+cos(a)*d,y+sin(a)*d,range(.8,1.8),range(.6,1.3),'#fff9dc99',null,0,range(0,TAU))}
}
function crab(c){
 for(let s of [-1,1])local(c,216,212,0,()=>{
 c.scale(s,1);c.lineJoin='round';c.lineCap='round';
 for(let i=0;i<5;i++){
 let y=-39+i*32,x=144-5*abs(1-i)**2;
 let p=i===4?[47,54,116,107,'Q',109,135,62,139,'Q',113,148,133,110,60,40]:i===0?[40,-32,84,-88,98,-120]:[58,y-23,x-15,y-40,'Q',x+21,y-12,x-5,y+6];
 shadow(c,7,9,3);shape(c,p,null,'#702407',20);clearSh(c);
 for(let [w,color] of [[18,'#b2350e'],[13,'#f66524'],[8,'#ffac64'],[3,'#ffe5ae']]){c.translate(0,-1.7);shape(c,p,null,color,w)}c.translate(0,6.8)
 }
 shadow(c,7,7,3);shape(c,[78,-95,'Q',51,-119,65,-142,89,-133,125,-153,'Q',139,-106,94,-89,'Z'],lin(c,94,-151,102,-94,'#ffb37e','#fd5622','#8c2902'));clearSh(c);shine(c,96,-126,29,6)
 });
 ball(c,216,214,91,81,['#ffa370','#eb542b','#b73808','#762205','#431807']);
 dust(c,217,199,52,89,['#f9db7e','#663021','#1c611a'],2.9);
 for(let x of [193,239])ball(c,x,142,6,7,brown,1)
}
function drawFood(c,b,id){
 let texture=12;
 switch(id){
 case 0:{
 crystals(b);
 local(c,215,225,-.19,()=>{
 let p=[-151,-2,'C',-149,-74,-60,-119,22,-117,'C',105,-116,156,-64,153,5,'C',149,77,90,123,14,118,'C',-62,114,-151,67,-151,-2,'Z'];
 let g=grad(c.createRadialGradient(-68,-59,3,4,-27,181),['#d5fff0','#b3e4d0','#95c5b7','#627f76','#354d46']);
 shadow(c,13,12,5);shape(c,p,g);clearSh(c);path(c,p);c.clip();
 c.fillStyle=lin(c,0,-92,4,120,'#ddfff600','#fffefd00','#21362c5c');c.fillRect(-155,-120,310,247);
 shine(c,-90,-43,80,39,.23,-.19);
 for(let i=0;i<365;i++)oval(c,range(-154,155),range(-118,118),range(.16,1.2),range(.2,.9),'#28504d23');
 for(let i=0;i<24;i++)oval(c,range(-124,110),range(-84,84),range(.8,1.9),range(.8,1.5),'#e8fff644')
 });texture=7;break}
 case 1:local(c,216,218,.069,()=>{
 local(b,216,218,.069,()=>block(b,-130,-136,260,273,15,['#bbeafa','#7ab9d4','#598fa3']));
 for(let j=0;j<3;j++)for(let i=0;i<2;i++)local(c,-117+i*122,-119+j*84,0,()=>{
 block(c,0,0,111,74,7,['#603628','#502a1f','#472419','#29110b']);
 shine(c,38,5,35,4,.31,.01);
 for(let k=0;k<7;k++)chip(c,range(10,97),range(8,61),range(.9,2.3),'#ffefcd')
 })});break;
 case 2:ball(c,216,218,150,135,gold);c.save();oval(c,216,218,148,134);c.clip();
 for(let a of [-.62,.95])local(c,216,217,a,()=>{for(let i=-4;i<=4;i++)for(let [w,col] of [[10,'#69351155'],[7,'#f9e5b7'],[3,'#fff7d4']])shape(c,[-154,i*43,'Q',-60,28+i*41,158,i*40],null,col,w)});
 dust(c,216,218,159,490,['#fff5c4','#a25411'],1.8);c.restore();texture=24;break;
 case 3:{
 let p=[];ring(c,216,225,147,90,(x,y,a)=>p.push(x+6*sin(7*a),225+(y-225)*.77+9*cos(5*a)));
 shadow(c);shape(c,p,radial(c,171,162,210,'#fffef5','#fbfaf3','#c6b9aa'),'#95522a',3);clearSh(c);
 ball(c,213,211,66,55,['#fff085','#ffbd14','#fa9201','#bf6200','#8f3e01'],.99);break}
 case 4:case 21:{
 let donut=id===4;
 ball(c,216,218,151,145,donut?brown:['#ffc677','#fc8a3c','#c44112','#7d2108','#380f03']);
 c.save();c.globalCompositeOperation='destination-out';
 if(donut)oval(c,216,218,48,50,'#fff');else{oval(c,216,218,21,24,'#fff');ring(c,216,218,84,8,(x,y,a)=>oval(c,x,y,23,47,'#fff',null,1,a))}
 c.restore();
 if(donut){
 c.save();c.globalCompositeOperation='source-atop';
 for(let j=-4;j<=5;j++)shape(c,[58,148+j*34,'Q',202,181+j*33,370,274+j*32],null,'#ffbf7080',3);
 dust(c,245,115,51,100,['#baac4c','#8c9a34','#fcdfa3'],5);c.restore()
 }else dust(c,216,218,165,116,['#75150a','#ef4a05','#af1f00'],4);break}
 case 5:pastry(c,216,202,132,1);dust(c,216,198,42,55,brown,3);texture=23;break;
 case 6:case 9:local(c,216,218,id===6?-.055:.04,()=>{for(let i=0;i<3;i++)for(let j=0;j<(id===6?1:3);j++)block(c,-137+i*93,-132+j*91,87,id===6?265:86,17,milk)});break;
 case 7:case 8:case 10:local(c,216,216,id===7?.09:-.06,()=>{
 block(c,-137,-131,274,262,31,id===8?['#fff3d5','#f6dab7','#ba986e']:cream);
 if(id===8)for(let i=0;i<82;i++)oval(c,range(-124,124),range(-120,120),range(2,7),range(3,7),pick(brown));
 if(id===10)for(let i=0;i<38;i++)chip(c,range(-123,123),range(-118,118),range(6,18),'#ffbd35ad')
 });break;
 case 11:case 28:{
 let blue=id===28,r=blue?54:51;
 if(blue){leaf(b,128,131,-2.88);leaf(b,277,295,.48);leaf(b,288,302,-.21)}
 function fruit(x,y){zone(x,y,r,r*.93);ball(c,x,y,r,r*.93,blue?['#a4accf','#6872a2','#3e4772','#24233c','#0e0f20']:cream,.2);
 if(blue){star(c,x-3,y-8,18,6,'#232238','#8582a4');oval(c,x-3,y-8,6,6,'#13162b')}}
 ring(c,216,217,r*1.99,6,(x,y,a)=>fruit(216+sin(a+.524)*r*1.99,217-cos(a+.524)*r*1.99));fruit(216,217);texture=blue?27:10;break}
 case 12:ball(c,216,220,150,141,['#ffc254','#fb8a10','#e46003','#9e3b00','#6f2600']);
 c.save();oval(c,216,220,148,139);c.clip();
 for(let i=0;i<110;i++){let a=range(0,TAU),r=sqrt(rand())*136;oval(c,216+cos(a)*r,220+sin(a)*r*.94,1.3,1.3,pick(['#ffdf8a38','#9e3b0030']))}
 c.restore();
 ring(c,216,216,141,11,(x,y)=>shape(c,[216,216,'Q',x*.63+86,y*.63+82,x,y],null,lin(c,216,216,x,y,'#7e300965','#74310000'),7));star(c,216,216,23,6,'#587022');texture=20;break;
 case 13:ball(c,216,216,150,138,['#d5fd69','#9eeb39','#68a92d','#395c0c']);ball(c,216,211,135,123,['#fffde9','#f8f8d9','#e7e7c6','#b5c383']);ring(c,216,211,20,5,(x,y,a)=>oval(c,x,y,5,10,'#50281a',null,1,a));break;
 case 14:local(c,216,219,-.62,()=>{
 let p=[-148,-62,'C',-91,-98,104,-81,165,-22,'Q',202,16,137,43,'C',58,80,-42,72,-146,72,'Z'];
 shadow(c);shape(c,p,lin(c,3,-82,-13,72,'#643124','#a75644','#76302a','#411910','#2a1009'));clearSh(c);
 c.save();path(c,p);c.clip();for(let i=0;i<355;i++){let x=range(-150,165),y=range(-78,78);oval(c,x,y,range(.3,3.8),range(.4,1.9),pick(['#ffc69c66','#240b0880']))}c.restore();
 oval(c,-143,6,26,68,lin(c,-153,-44,-118,74,'#ffcc51','#ed9722','#925009'));dust(c,-139,10,24,46,['#e89a01','#904017','#ffeb8d'],3)
 });texture=26;break;
 case 15:ball(c,166,232,106,112,cream);
 for(let i=0;i<730;i++){let a=range(0,TAU),r=sqrt(rand())*102;oval(c,166+r*sin(a),226+r*cos(a),3,6,pick(cream.slice(0,3)),'#97836e72',.5,a)}
 local(c,282,203,-.23,()=>{ball(c,0,0,80,125,gold);for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)if(abs(j)+abs(i)<3)block(c,i*51-23,j*48-21,48,43,9,gold)});break;
 case 16:dust(b,216,232,159,147,['#c19356','#fff0cc']);for(let x of [140,292]){ball(c,x,217,79,113,gold,.5,-.2);shine(c,x+5,212,7,96,.6,-.14)}break;
 case 17:dust(b,216,224,157,89,['#f1c772','#ffe9ab'],5);
 for(let [x,y] of [[216,141],[144,280],[288,280]])local(c,x,y,.046,()=>{
 let p=[0,-64,'C',58,-53,96,57,16,61,-23,61,'C',-94,55,-50,-56,0,-64];
 shadow(c);shape(c,p,radial(c,-26,-39,119,'#c68b73','#793222','#36140a'));clearSh(c);
 shape(c,[-50,-30,'Q',0,-102,50,-29,'Q',0,-36,-50,-30],lin(c,-30,-53,29,-20,'#ffe593','#c79344'));shine(c,-37,-19,24,8,.3)
 });break;
 case 18:case 19:case 20:{
 let tea=id===18;dust(b,216,220,156,80,['#ffcf58','#fff2c9'],6);ball(c,216,219,149,131,tea?['#ffd791','#d7925b','#ac5e2d','#6d3518']:['#fff9cd','#ffe695','#ffcf5d','#915121']);
 if(tea)for(let i=0;i<23;i++){let a=range(-1.28,1.13),r=range(54,107);zone(216+r*sin(a),219+r*cos(a),14);ball(c,216+r*sin(a),219+r*cos(a),14,14,brown,.88)}
 if(id===19){dust(c,216,210,113,175,['#c67e13','#fff6b1']);ring(c,216,216,79,5,(x,y)=>{zone(x,y,31);ball(c,x,y,31,30,milk)})}
 break}
 case 22:for(let i=0;i<4;i++){let x=98+i*78,y=(i===0||i===3)?164:122;ball(c,x,y,37,54,milk,.35,(i-1.5)*.29);ball(c,x,y-8,25,38,['#ffc3cf','#ff7898','#a32a4b'],.68,(i-1.5)*.29)}
 for(let k of [1,.68])local(c,216,272,0,()=>{c.scale(k,k);shadow(c);shape(c,[-123,18,'C',-101,-22,-64,-88,0,-80,'C',59,-88,102,-22,123,18,'Q',159,119,0,75,'Q',-158,119,-123,18],radial(c,-32,-39,157,...(k===1?milk:['#ffceda','#fa8197','#a8334a']))) });break;
 case 23:dust(b,216,223,166,87,['#523533','#78d2ba','#408f74'],12);
 ball(c,216,222,132,132,['#835655','#563330','#301715','#190a07'],.12);
 for(let j=0;j<6;j++)shine(c,124+j*29,190,15,97,.11,.29);
 dust(c,156,143,56,10,['#7ddfc8'],10);break;
 case 24:crab(c);texture=23;break;
 case 25:snowflake(c);texture=22;break;
 case 26:dust(b,216,213,168,202,['#834712','#eebd70','#ffe1a7'],6);
 for(let i of [-1,1])local(c,216,193,i*.32,()=>pastry(c,i*64,12,84,i));
 texture=23;break;
 case 27:shape(c,[245,159,296,57],null,'#277167',19);for(let i=0;i<6;i++)shape(c,[287-i*8,58+i*16,302-i*8,68+i*16],null,'#f2ffe9',6);
 shadow(c);shape(c,[116,148,316,148,290,339,143,339,'Z'],lin(c,124,244,300,245,'#663219','#ffe9be','#bb8045','#ebbd86','#844d24'),'#fff7d5',5);clearSh(c);
 ball(c,216,149,110,41,['#fff5cb','#deaf7a','#a36632','#fff4d6']);
 function pearl(x,y){zone(x,y,14);ball(c,x,y,14,13,brown,.95)}
 ring(c,216,147,87,9,(x,y)=>pearl(x,147+(y-147)*.38));for(let i=0;i<10;i++)pearl(156+i%5*31,278+floor(i/5)*31+range(-9,9));
 pearl(216,147);break;
 case 29:star(c,216,222,153,14,'#daaf60','#fff5dc');ball(c,216,222,133,122,['#fffadc','#ffde90','#ae6517','#efc785']);dust(c,216,219,118,476,['#fff8cc','#e59816','#c5872d'],3);
 ring(c,216,214,76,7,(x,y)=>{zone(x,y,24);ball(c,x,y,24,23,milk)});zone(216,214,28);ball(c,216,214,28,27,milk);break;
 case 30:ball(c,216,265,134,71,['#ace3eb','#fdf6e9','#d96b61','#65221c']);for(let i=-6;i<=6;i++){let a=i*.235;local(c,216,244,a,()=>{shadow(c,3,3,2);shape(c,[0,3,'Q',-45,-183,0,-166,'Q',45,-183,0,3],lin(c,-23,-47,24,-149,'#85becd','#ba5571','#ffcecb','#fff7ca'))})}ring(c,216,250,102,21,(x,y)=>ball(c,x,252+(y-250)*.38,9,9,['#fffff1','#b3dfea','#6789a0'],.9));ball(c,216,242,46,44,['#fffdfb','#fff3d9','#debbb2','#8a5c52'],.6);star(c,121,251,31,5,'#df7045','#ffe8bd');break;
 case 31:shadow(c);shape(c,[214,95,'C',129,18,18,154,103,274,'Q',211,424,328,275,'C',409,164,289,21,214,95],radial(c,164,145,230,'#ffa0a7','#f17979','#e4ab8c','#a26a50','#573529'));clearSh(c);
 shape(c,[211,118,'Q',222,74,260,74],null,'#673821',9);leaf(c,224,94,-.32);shine(c,174,152,37,77,.4,.38);texture=20;break
 case 32:{
  // 美乃滋炸鸡腿 (Default Hero): photorealistic plump crispy drumstick + sculpted porcelain bone + creamy zigzag mayo
  local(c,210,210,.55,()=>{
   // Sculpted double-knuckle porcelain bone protruding bottom-right
   shadow(c,15,13,6,'rgba(42,18,6,.46)');
   let bp=[54,-18,'C',84,-15,118,-17,144,-26,'C',166,-35,188,-24,187,-6,'C',186,0,186,4,187,10,'C',189,29,169,39,147,29,'C',122,17,86,18,54,20,'Z'];
   shape(c,bp,lin(c,124,-34,126,35,'#f7f8fb','#e5e7ee','#c2c3cb','#8c8d96','#d3d5dc'));clearSh(c);
   c.save();path(c,bp);c.clip();
   // Cylindrical shaft contour shading & joint dimple
   c.fillStyle=lin(c,60,-20,186,-20,'#9e7c5a55','#ffffff00','#ffffff00','#7a7a8433');c.fillRect(50,-40,145,80);
   oval(c,176,1,12,21,radial(c,173,1,16,'#6e6d7766','#9a9aa322','#ffffff00'));
   oval(c,160,-15,16,13,radial(c,156,-19,18,'#ffffffff','#e6e8f066','#ffffff00'));
   oval(c,162,14,15,12,radial(c,158,10,16,'#ffffffc0','#cfd2dc44','#ffffff00'));
   shine(c,114,-9,44,6.5,.88,-.02);
   oval(c,72,2,18,26,'#9e70454a');
   c.restore();
   path(c,bp);paint(c,null,'#736e7355',1.2);
   // Subtle crispy cartilage & browned meat collar tightly hugging bone root
   shadow(c,5,4,2,'rgba(52,20,4,.35)');
   oval(c,58,0,18,30,radial(c,52,-10,36,'#ffd97d','#c8761c','#753508','#3f1903'));clearSh(c);
   // Smooth plump organic drumstick silhouette (gentle curved contour, zero sharp spikes!)
   let mp=[-146,-4,'C',-148,-62,-102,-102,-42,-98,'C',8,-95,48,-60,64,-18,'C',71,-2,71,6,63,20,'C',46,58,6,92,-44,96,'C',-104,100,-146,58,-146,-4,'Z'];
   shadow(c,18,17,7,'rgba(44,17,5,.56)');
   shape(c,mp,radial(c,-86,-42,208,'#ffe999','#efb034','#c97316','#8a400a','#4a1e04'));clearSh(c);
   // Soft scalloped crispy batter bumps along outer edge (small organic nubs, not spikes!)
   const rimPts=[];
   for(let i=0;i<54;i++){
    let a=TAU*i/54,ca=cos(a),sa=sin(a);
    let rx=ca<0?106:104,ry=95*(ca<0?1.02:(.78-.28*max(0,ca)));
    let px=-38+ca*rx*(1+.028*sin(a*7+.5)),py=sa*ry*(1+.028*cos(a*9-.3));
    if(px<58)rimPts.push([px,py]);
   }
   for(let [rx,ry] of rimPts){
    let nr=range(4.2,9.2);
    oval(c,rx+range(-3,3),ry+range(-3,3),nr*range(.9,1.25),nr*range(.75,1.05),
     pick(['#df8c20','#b86011','#f2b640','#8a3f08']),'#5a250438',.6,range(0,TAU));
   }
   c.save();path(c,mp);c.clip();
   // Broad warm golden base shading & subtle underside ambient occlusion
   c.fillStyle=radial(c,-78,-38,185,'#fff4bf66','#f2b03500','#5a230455');c.fillRect(-165,-115,250,230);
   c.fillStyle=lin(c,-60,-98,-12,102,'#fff3bd2e','#ffffff00','#2c0f0278');c.fillRect(-165,-115,250,230);
   // Layer 1: deep toasted crevices creating 3D fried crunch valleys
   for(let i=0;i<110;i++){
    let a=range(0,TAU),d=sqrt(rand());
    let fx=-38+cos(a)*d*104,fy=sin(a)*d*92,r=range(4.2,9.8);
    oval(c,fx+1.2,fy+1.8,r*1.12,r*.76,'rgba(62,24,4,.36)',null,0,range(0,TAU));
   }
   // Layer 2: ~240 dense small organic crispy fried-chicken batter nubs (3-11px) with directional lighting
   for(let i=0;i<240;i++){
    let a=range(0,TAU),d=sqrt(rand());
    let fx=-38+cos(a)*d*106,fy=sin(a)*d*94;
    if(fx>64)continue;
    let r=range(2.8,7.6),ang=range(0,TAU);
    let shade=clamp((-fx-38)/130*.5+(-fy)/100*.5+.5);
    let col=shade>.68?pick(['#ffeda6','#f7c552','#e89e28']):shade>.38?pick(['#e29624','#c77116','#f0b43b']):pick(['#9e4b0b','#783407','#b96212']);
    oval(c,fx+.9,fy+1.3,r*1.08,r*.74,'rgba(52,19,3,.34)',null,0,ang);
    oval(c,fx,fy,r*range(.85,1.25),r*range(.65,.95),col,null,0,ang);
    if(r>4.2&&shade>.32)oval(c,fx-r*.25,fy-r*.28,r*.45,r*.28,'rgba(255,246,196,.48)',null,0,ang-.3);
   }
   // Layer 3: tiny golden-brown crunchy flake micro-specks & crispy toasted crumbs
   dust(c,-40,0,114,220,['#fff2be','#f5bf45','#a6500d','#522104','#d9841b'],2.3);
   c.restore();
   // Subtle glossy warm oil sheen over upper meat curve
   shine(c,-74,-34,42,22,.16,-.32);
   // Thick smoothly piped creamy zigzag white mayonnaise ribbon with warm cast shadow & tubular sheen
   let mz=[-110,16,'C',-90,-48,-66,-56,-50,-2,'C',-34,48,-10,46,6,-18,'C',20,-62,40,-54,36,-4,'C',34,28,46,30,56,6];
   c.save();c.lineCap='round';c.lineJoin='round';
   c.translate(3.5,5.5);shape(c,mz,null,'rgba(58,24,4,.46)',25);c.translate(-3.5,-5.5);
   c.translate(1.2,1.8);shape(c,mz,null,'#c5b497',22.5);c.translate(-1.2,-1.8);
   shape(c,mz,null,'#ece3d0',21.5);
   c.translate(-.8,-.8);shape(c,mz,null,'#f8f4ea',17);
   c.translate(-1.4,-1.8);shape(c,mz,null,'#fffef9',10.5);
   c.translate(-1.4,-1.8);shape(c,mz,null,'rgba(255,255,255,.94)',3.8);
   c.restore();
   // Rounded creamy sheen droplets on mayo start & end tips
   shine(c,-112,11,5.2,3.4,.85,-.4);
   shine(c,53,1,4.8,3.2,.82,-.3);
  });
  texture=18;break;
 }
 case 33:{
  // 冰糖葫芦: two vertical bamboo skewers, 6 glossy cut ruby hawthorn berries under glassy amber sugar glaze
  const drawSkewer=x=>{
   shadow(c,7,6,3,'rgba(44,16,8,.42)');
   shape(c,[x-3.5,62,x+3.5,62,x+4.2,398,x-4.2,398,'Z'],lin(c,x-4,0,x+4,0,'#7a4e26','#ebd09b','#c29356','#69401d'));clearSh(c);
   shape(c,[x-3.5,62,x,42,x+3.5,62,'Z'],lin(c,x-3,44,x+3,62,'#8d5d30','#f1d8aa','#9b6b3a'));
   // Translucent vertical sugar drips connecting berries
   for(let y of [166,260]){
    oval(c,x+range(-5,5),y,8,18,'#ffcf8575','#fff6d288',.8);
   }
  };
  drawSkewer(158);drawSkewer(274);
  const drawBerry=(bx,by)=>{
   local(c,bx,by,range(-.06,.06),()=>{
    // Thick caramelized amber glass glaze halo with subtle bottom drip
    shadow(c,12,11,4,'rgba(72,12,16,.46)');
    let gp=[-50,-4,'C',-51,-46,51,-46,50,-4,'C',51,28,28,48,11,46,'Q',0,57,-11,45,'C',-34,46,-51,26,-50,-4,'Z'];
    shape(c,gp,radial(c,-18,-20,70,'#fff3cc88','#ffcb6b77','#e86c2c66','#b32a1866'));clearSh(c);
    // Plump ruby hawthorn berry skin
    ball(c,0,0,46,43,['#ff7a7b','#dc2030','#a30e1e','#5e0610'],.36);
    // Cut translucent berry flesh top showing rosy radial pulp & seeds
    oval(c,0,-2,37,34,radial(c,-8,-10,44,'#ffd6ce','#f07d82','#ca2d3c','#941422'));
    c.save();oval(c,0,-2,36,33);c.clip();
    for(let i=0;i<16;i++){
     let a=TAU*i/16;
     shape(c,[0,-2,cos(a)*36,-2+sin(a)*33],null,i%2?'#fff0ea3a':'#8e0d1a38',2.2);
    }
    oval(c,0,-2,13,12,radial(c,-3,-4,14,'#fff4d8','#efc2b4','#d67b7e'));
    // Pale cream hawthorn seeds
    for(let i=0;i<5;i++){
     let a=TAU*i/5-.3;
     oval(c,cos(a)*7.5,-2+sin(a)*7,3.1,4.6,'#fff3c4','#b37039',.6,a+1.57);
    }
    c.restore();
    // Crisp glassy sugar glaze specular highlights & bottom bounce
    shine(c,-18,-21,21,8.5,.92,-.48);
    oval(c,-10,-27,2.8,2,'#ffffffff');
    shine(c,20,17,12,5.5,.42,-.52);
    shape(c,[-31,-14,'C',-24,-33,4,-38,24,-30],null,'#fffef59e',2.4);
    shape(c,[-22,30,'Q',0,40,24,29],null,'#ffd8838a',2.2);
    // Tiny toasted sesame seeds
    for(let i=0;i<6;i++){
     let a=range(0,TAU),rr=range(14,35);
     oval(c,cos(a)*rr,sin(a)*rr*.9,2.1,1.1,'#fff2c6cc',null,0,range(0,TAU));
    }
   });
  };
  for(let [bx,by] of tanghuluBerries)drawBerry(bx,by);
  texture=5;break;
 }
 case 34:{
  // 冰镇西瓜: triangular watermelon slice + green striped rind + mint leaves + 6 translucent ice cubes
  const drawMint=(x,y,a,sc)=>{
   local(c,x,y,a,()=>{
    c.scale(sc,sc);
    shadow(c,5,5,2,'rgba(24,52,20,.38)');
    shape(c,[0,0,'Q',22,-22,56,0,'Q',26,22,0,0,'Z'],lin(c,18,-10,24,12,'#2d4a1b','#84b846','#3c721f','#183814'));clearSh(c);
    shape(c,[2,0,'Q',27,-2,52,0],null,'#e2f4a8aa',1.3);
    for(let i=1;i<=3;i++)shape(c,[i*13,0,i*13+9,-7,'M',i*13,0,i*13+9,7],null,'#d5eea066',.9);
   });
  };
  drawMint(148,184,-2.65,1.02);drawMint(158,214,-2.12,.76);
  // Watermelon slice pointing up
  const outerRind=[216,90,'C',222,90,322,226,348,284,'Q',216,386,84,284,'C',110,226,210,90,216,90,'Z'];
  shadow(c,16,15,5,'rgba(52,22,12,.45)');
  shape(c,outerRind,radial(c,186,256,220,'#76c440','#438c25','#1f5217'));clearSh(c);
  // Dark wavy tiger stripes on outer green rind
  c.save();path(c,outerRind);c.clip();
  for(let i=-4;i<=4;i++){
   let sx=216+i*32;
   shape(c,[sx-9,264,'Q',sx+5,310,sx-6,368],null,'#173e1399',11);
  }
  c.restore();
  // Crisp white/pale-lime inner rind pith band
  shape(c,[216,94,'C',222,94,316,224,340,278,'Q',216,366,92,278,'C',116,224,210,94,216,94,'Z'],
   lin(c,216,260,216,336,'#f6f8df','#ddefb2','#98cd5f'));
  // Lush crimson juicy flesh
  const flesh=[216,98,'C',222,98,308,218,330,270,'Q',216,347,102,270,'C',124,218,210,98,216,98,'Z'];
  shape(c,flesh,radial(c,194,166,225,'#ff7f82','#f23c46','#ce1f2d','#92121d'));
  c.save();path(c,flesh);c.clip();
  // Subtle juicy fibrous grain & chilled sheen
  for(let i=0;i<180;i++){
   let fy=range(108,306),hw=(fy-98)*.54,fx=216+range(-hw,hw);
   oval(c,fx,fy,range(1.2,4.2),range(.5,1.4),pick(['#ffb8bc33','#7e0b1428','#fff5f538']),null,0,Math.atan2(fy-98,fx-216));
  }
  shine(c,184,182,38,76,.22,.44);
  // Natural teardrop black watermelon seeds
  const seeds=[
   [216,156,0],[194,192,-.26],[238,192,.26],[172,226,-.4],[216,220,0],[260,226,.4],
   [146,258,-.52],[184,254,-.22],[216,260,0],[248,254,.22],[286,258,.52],
   [164,284,-.35],[200,289,-.1],[232,289,.1],[268,284,.35]
  ];
  for(let [sx,sy,ang] of seeds){
   local(c,sx,sy,ang,()=>{
    oval(c,0,1,6.4,9.8,'#7c0e1855');
    shape(c,[0,-8,'C',5.4,-2,5.6,6.8,0,8.2,'C',-5.6,6.8,-5.4,-2,0,-8,'Z'],radial(c,-1.5,-2,10,'#5d423b','#241310','#0e0605'));
    oval(c,-1.6,-1.6,1.5,3.2,'#ffffff8a');
   });
  }
  c.restore();
  // Glossy icy bevel along top-left cut edge
  shape(c,[216,101,'C',190,142,140,212,108,266],null,'rgba(255,255,255,.46)',3);
  // 6 crystal-clear translucent faceted cyan ice cubes nestled around base
  for(let [ix,iy,iw,ih,ia] of melonIceCubes){
   local(c,ix,iy,ia,()=>{
    shadow(c,8,7,3,'rgba(24,78,108,.34)');
    let cube=[-iw*.84,-ih*.66,iw*.22,-ih*1.02,iw*1.02,-ih*.38,iw*.8,ih*.76,-iw*.2,ih*1.02,-iw*.96,ih*.36,'Z'];
    shape(c,cube,lin(c,-iw,-ih,iw,ih,'#f7fefff2','#c2f1ffde','#6ec2e3c8','#499ac2d1'),'#ffffffe0',1.5);clearSh(c);
    shape(c,[-iw*.84,-ih*.66,iw*.22,-ih*1.02,iw*.08,-ih*.04,-iw*.88,ih*.12,'Z'],lin(c,-iw,-ih,0,0,'#ffffff99','#d9f7ff50'));
    shape(c,[iw*.22,-ih*1.02,iw*1.02,-ih*.38,iw*.8,ih*.76,iw*.08,-ih*.04,'Z'],'#5eb2d962');
    shape(c,[-iw*.88,ih*.12,iw*.08,-ih*.04,-iw*.2,ih*1.02,-iw*.96,ih*.36,'Z'],'#a3e4fa66');
    shape(c,[-iw*.52,-ih*.48,iw*.14,-ih*.7],null,'#ffffffff',2.6);
    shape(c,[-iw*.1,ih*.72,iw*.54,ih*.5],null,'#e6fcffbb',1.6);
    oval(c,-iw*.3,-ih*.24,iw*.2,ih*.12,'#ffffffaa',null,0,-.5);
   });
  }
  // Tiny chilled condensation droplets on upper melon surface
  for(let [dx,dy,dr] of [[186,158,2.6],[244,166,2.2],[162,216,2.8],[266,208,2.4],[206,242,2.1]]){
   oval(c,dx,dy,dr,dr*1.12,'#ffffff44','#ffffffcc',.7);oval(c,dx-dr*.3,dy-dr*.3,dr*.35,dr*.3,'#ffffffff');
  }
  texture=10;break;
 }
 case 35:{
  // 莲花酥: lush softly layered 3-tier dusty-pink puff pastry lotus flower + fluffy golden stamen center
  const drawPetal=(ang,len,wid,cDark,cMid,cEdge,tier)=>{
   local(c,216,218,ang,()=>{
    shadow(c,tier===0?12:8,tier===0?10:6,3,'rgba(72,32,48,.36)');
    let p=[0,0,'C',-wid*1.08,-len*.32,-wid*.95,-len*.76,0,-len,'C',wid*.95,-len*.76,wid*1.08,-len*.32,0,0,'Z'];
    shape(c,p,lin(c,0,0,0,-len,cDark,cMid,cEdge),'#faeef1cc',1);clearSh(c);
    c.save();path(c,p);c.clip();
    // Soft feathered concentric pastry sheen & delicate rose-vein shading
    oval(c,0,-len*.78,wid*.92,len*.38,radial(c,0,-len*.84,wid,'#fff5f8a8','#f2ccd933','#ffffff00'));
    for(let k=1;k<=3;k++){
     let t=.28+k*.18;
     shape(c,[-wid*.74,-len*t,'Q',0,-len*(t+.14),wid*.74,-len*t],null,k===3?'#fff8f988':'#8a456122',k===3?2.8:1.6);
    }
    shape(c,[0,-len*.12,0,-len*.82],null,'#783a541f',2.2);
    shine(c,-wid*.22,-len*.62,wid*.28,len*.24,.32,-.2);
    c.restore();
    shape(c,[-wid*.52,-len*.8,'Q',0,-len*1.02,wid*.52,-len*.8],null,'#fff6f8dd',2.2);
   });
  };
  dust(c,216,222,162,125,['#f7e6eb','#c98fa5','#edd0da'],4.1);
  for(let i=0;i<10;i++)drawPetal(i*TAU/10,150,44,'#753a51','#be7b96','#f6dee6',0);
  for(let i=0;i<8;i++)drawPetal(i*TAU/8+.39,110,36,'#86455e','#d193ab','#fbe8ee',1);
  for(let i=0;i<6;i++)drawPetal(i*TAU/6+.15,74,28,'#99556f','#e1abc0','#fff2f6',2);
  // Plush fluffy golden-yellow chrysanthemum stamen center
  shadow(c,10,8,2,'rgba(110,64,12,.38)');
  oval(c,216,218,39,39,radial(c,206,208,44,'#fff8c4','#ffd84c','#d88e16','#854b06'));clearSh(c);
  for(let i=0;i<56;i++){
   let a=TAU*i/56+range(-.06,.06),rr=range(9,37);
   shape(c,[216+cos(a)*5,218+sin(a)*5,216+cos(a)*rr,218+sin(a)*rr],null,pick(['#ffe97f','#f6bd2c','#fffbe0']),1.8);
   oval(c,216+cos(a)*rr,218+sin(a)*rr,2.5,2.5,pick(['#fffde6','#ffdf5c','#cf7f10']));
  }
  for(let i=0;i<18;i++){
   let a=range(0,TAU),rr=range(2,18);
   oval(c,216+cos(a)*rr,218+sin(a)*rr,3.2,3.2,pick(['#fffbe0','#ffd447','#e59a16']));
  }
  dust(c,216,218,22,42,['#fff9db','#d48814','#ffed80'],1.9);
  texture=16;break;
 }
 case 36:{
  // 鲑鱼籽寿司: circular overhead nori-wrapped cup + white sushi rice + 25 glowing orange ikura pearls
  // Loose cooked rice grains resting on wood tabletop
  c.save();shadow(c,2,2,1,'rgba(52,30,14,.25)');
  for(let i=0;i<36;i++){
   let a=range(0,TAU),rr=range(136,166);
   oval(b,216+cos(a)*rr,224+sin(a)*rr*.92,6.2,3.1,pick(['#fffefa','#f4f0e6','#e3ddd0']),'#b8b0a144',.5,range(0,TAU));
  }
  c.restore();
  // Dark green-black crinkled nori cylindrical side depth
  shadow(c,18,16,4,'rgba(24,18,10,.52)');
  let side=[81,214,'C',81,316,132,348,216,348,'C',300,348,351,316,351,214,'Z'];
  shape(c,side,lin(c,82,276,350,276,'#09120e','#22382c','#122019','#2f4938','#0a120e'));clearSh(c);
  // Nori crinkled top rim
  let rim=[];
  for(let i=0;i<60;i++){
   let a=TAU*i/60,wob=1+.018*sin(a*9)+.012*cos(a*17);
   rim.push(216+cos(a)*136*wob,214+sin(a)*126*wob);
  }
  rim.push('Z');
  shape(c,rim,radial(c,188,162,190,'#304b3b','#1a2c22','#0c1711'));
  // Subtle roasted nori sheen lines along front wall
  for(let i=0;i<16;i++){
   let rx=104+i*15;
   shape(c,[rx,292,'Q',rx+range(-4,4),318,rx,336],null,i%2?'#42634e38':'#050a0766',3);
  }
  // Fluffy white sushi rice bed
  oval(c,216,214,120,111,radial(c,192,188,140,'#fffefc','#f5f1e6','#d8d0c1','#aaa293'));
  c.save();oval(c,216,214,119,110);c.clip();
  for(let i=0;i<145;i++){
   let a=range(0,TAU),rr=sqrt(rand())*112;
   oval(c,216+cos(a)*rr,214+sin(a)*rr*.92,6.8,3.6,pick(['#fffefa','#f2ede1','#e1d9c9']),'#a59a8a44',.5,range(0,TAU));
  }
  c.restore();
  // 25 plump translucent orange-amber salmon roe pearls
  for(let [px,py] of ikuraPearls){
   local(c,px,py,0,()=>{
    shadow(c,5,5,2,'rgba(92,28,4,.48)');
    let pr=17.2;
    oval(c,0,0,pr,pr*.95,radial(c,-5.5,-6,pr*1.32,'#ffe496','#ff9929','#ef500b','#b22603','#731502'));clearSh(c);
    // Warm translucent caustic glow lower-right
    oval(c,4.5,5.5,7.2,5.6,'#ffbb5288',null,0,-.45);
    // Tiny ruby nucleus dot inside roe pearl
    oval(c,3.5,2.5,4.2,3.9,radial(c,2.5,1.5,5,'#ff5822','#9e1204'));
    // Crisp glossy wet highlights
    shine(c,-5.6,-6.2,6.6,3.4,.95,-.58);
    oval(c,-1.5,-9.2,1.9,1.5,'#ffffffdd');
   });
  }
  texture=6;break;
 }
 case 37:{
  // 玉米排骨: plump glossy butter-roasted sweet corn cob + succulent caramelized mahogany BBQ pork rib
  local(c,166,212,-.42,()=>{
   // Crisp green outer husk leaves cradling cob tip
   shape(c,[-38,-82,'Q',-16,-144,12,-98,'Q',-10,-88,-38,-82,'Z'],lin(c,-18,-132,12,-84,'#a4d658','#5c8c26','#2d5212'));
   shape(c,[12,-88,'Q',34,-128,44,-84,'Q',26,-78,12,-88,'Z'],lin(c,20,-120,38,-82,'#8ec24a','#4d7a1d','#274510'));
   shadow(c,15,14,5,'rgba(56,24,6,.48)');
   rect(c,-58,-98,116,196,44,lin(c,-58,0,58,0,'#9e5508','#f5ba2c','#ffea78','#cf7d10','#6b3505'));clearSh(c);
   c.save();rect(c,-56,-96,112,192,42,'#d48617');c.clip();
   for(let r=-4;r<=4;r++){
    for(let k=-2;k<=2;k++){
     let kx=k*22+(r%2)*9,ky=r*21;
     let sear=abs(k)<2&&rand()<.42;
     oval(c,kx,ky,11.8,10.5,radial(c,kx-3.2,ky-3.2,15.5,sear?'#ffe37a':'#fffdd6','#ffd638','#e39110','#8c4706'));
     if(sear)oval(c,kx+1.2,ky+1.2,5.6,3.8,'#7d310470');
     shine(c,kx-3.2,ky-4,4.8,2.4,.88,-.35);
    }
   }
   // Glossy melted butter sheen streak across corn cob
   shine(c,-16,-18,22,74,.28,-.05);
   c.restore();
  });
  // Right: sculpted arched caramelized mahogany BBQ pork rib
  local(c,268,224,.34,()=>{
   for(let bx of [-30,18]){
    shadow(c,6,6,2,'rgba(44,18,8,.42)');
    rect(c,bx-9,62,18,50,8,lin(c,bx-9,88,bx+9,88,'#c8bba8','#fffdf5','#b29a82'));
    oval(c,bx,108,8.5,5.2,'#9c7150');
    rect(c,bx-8,-102,16,34,7,lin(c,bx-8,-86,bx+8,-86,'#c2b4a0','#fffbf2','#9e8770'));
   }
   clearSh(c);
   shadow(c,16,15,5,'rgba(48,14,4,.56)');
   let rib=[-58,-48,'C',-66,-86,44,-90,54,-48,'C',66,2,62,48,46,76,'C',22,92,-38,92,-52,66,'C',-66,34,-52,-12,-58,-48,'Z'];
   shape(c,rib,radial(c,-20,-28,128,'#ffc473','#cc4e19','#822109','#3e0d03'));clearSh(c);
   c.save();path(c,rib);c.clip();
   // Sculpted glossy caramelized rib ridges & dark char marks
   for(let i=-2;i<=2;i++){
    shape(c,[-62,i*27,'Q',-2,i*27-16,64,i*27+8],null,'#2a07027a',10);
    shape(c,[-56,i*27-6,'Q',0,i*27-20,56,i*27+1],null,'#ffb26366',4.2);
   }
   shine(c,-18,-36,34,11,.76,-.28);
   shine(c,14,10,28,9,.58,.2);
   shine(c,-24,28,22,7,.52,-.44);
   // Crisp toasted white sesame seeds & fresh bright green scallion rings
   for(let i=0;i<24;i++)oval(c,range(-42,42),range(-62,64),2.6,1.4,pick(['#fff5d0','#f0d090']),null,0,range(0,TAU));
   for(let i=0;i<10;i++){
    let sx=range(-38,38),sy=range(-52,58);
    oval(c,sx,sy,6.2,3.8,'#5d9e28','#c3f273',1.3,range(0,TAU));
   }
   c.restore();
  });
  texture=15;break;
 }
 case 38:{
  // 芋泥冰三明治: lush triangular crispy golden waffle sandwich overflowing with swirled pastel-purple taro cream & mochi cubes
  c.save();shadow(c,2,2,1,'rgba(52,26,48,.2)');
  dust(b,216,258,156,58,['#d4b4ed','#b57845','#f5e6cf','#8c52bd'],3.6);
  c.restore();
  // Rounded triangular waffle cookie proportions centered cleanly at (216, 218)
  const topTri=[108,108,'Q',110,96,124,99,336,142,'Q',348,145,341,158,194,332,'Q',182,344,172,330,108,108,'Z'];
  // Bottom crispy wafer triangle peeking cleanly below
  shadow(c,18,16,5,'rgba(48,22,38,.48)');
  shape(c,[118,128,'Q',120,116,134,119,346,162,'Q',358,165,351,178,204,352,'Q',192,364,182,350,118,128,'Z'],
   lin(c,136,136,280,350,'#a66b30','#703e18','#442008'));clearSh(c);
  // Generous thick pillowing purple taro cream bulging smoothly along sandwich edge
  let bulge=[110,122,'C',100,194,118,282,174,344,'C',198,366,246,352,286,306,'C',332,254,362,196,348,158,'C',278,176,184,166,110,122,'Z'];
  shadow(c,12,11,4,'rgba(64,32,88,.44)');
  shape(c,bulge,radial(c,192,256,192,'#f6ebff','#c9a0ed','#905ec9','#542f86'));clearSh(c);
  c.save();path(c,bulge);c.clip();
  for(let i=0;i<7;i++)shape(c,[114+i*28,222+i*12,'Q',216,262+i*10,342,192+i*15],null,i%2?'#fff8ff68':'#5c319468',10);
  shine(c,192,272,46,16,.52,-.28);
  c.restore();
  // Top crisp toasted golden waffle cookie crust
  shape(c,topTri,lin(c,122,108,298,286,'#fae09f','#db9d4b','#a46322'),'#6e3b12',2.8);
  c.save();path(c,topTri);c.clip();
  // Crisp toasted golden waffle lattice dimples with raised ridges
  local(c,216,192,-.45,()=>{
   for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
    rect(c,i*28-10,j*28-10,19,19,4,'#824b1894','#ffeab68c',1.4);
    rect(c,i*28-8,j*28-8,15,15,3,'#6b391044');
   }
  });
  // Lush swirled taro cream generously draped across lower half of the triangle
  let spill=[106,196,'C',144,228,196,216,246,192,'C',284,174,320,168,354,180,356,364,104,364,'Z'];
  shape(c,spill,radial(c,198,248,156,'#f6ecff','#c89fee','#8a57c2','#532e85'));
  c.save();path(c,spill);c.clip();
  for(let i=0;i<6;i++)shape(c,[118,238+i*19,'Q',220,218+i*21,326,204+i*17],null,i%2?'#faf2ff80':'#5d339160',9);
  shine(c,188,242,42,15,.44,-.35);
  c.restore();
  // Chunky diced purple taro & plush white mochi cubes
  const chunks=[
   [172,258,19,17,'#7d4bb3',.18],[220,282,21,18,'#fffdf9',-.28],[266,232,17,16,'#9b6ad4',.38],
   [236,218,16,15,'#fff9ff',.12],[192,306,16,14,'#6b3b9e',-.22],[298,200,15,14,'#f8f2ff',.46],
   [158,168,18,16,'#d8b8f5',-.18],[146,218,16,15,'#fffef9',.24]
  ];
  for(let [cx,cy,cw,ch,cc,ca] of chunks){
   local(c,cx,cy,ca,()=>{
    shadow(c,4,4,2,'rgba(44,22,68,.38)');
    rect(c,-cw*.5,-ch*.5,cw,ch,4,cc,'#ffffffaa',1);
    clearSh(c);
   });
  }
  dust(c,216,238,118,86,['#fff6ff','#8d52be','#d99c4e','#5b3085'],3);
  local(c,148,136,.3,()=>{star(c,0,0,16,5,'#ede0ff','#8d5ec7');oval(c,0,0,4.2,4.2,'#fff9c7')});
  c.restore();
  shape(c,[118,101,338,145],null,'#ffedc2cc',3.6);
  texture=12;break;
 }
 case 39:{
  // 弹珠汽水: translucent sky-aqua carbonated soda liquid filling pouch + caustics + ~92 sparkling bubbles
  let liq=[54,60,'C',138,52,294,52,378,60,'C',386,142,386,292,378,376,'C',294,384,138,384,54,376,'C',46,292,46,142,54,60,'Z'];
  shape(c,liq,radial(c,196,178,242,'#f2feffdf','#aaeaffcc','#5bc8edd1','#369bc4cc'));
  c.save();path(c,liq);c.clip();
  // Delicate wavy caustic light ribbons
  for(let i=0;i<6;i++){
   let y=82+i*56;
   shape(c,[30,y,'C',130,y-22,220,y+24,404,y-14],null,i%2?'rgba(255,255,255,.32)':'rgba(196,246,255,.28)',14+i*1.5);
  }
  shine(c,152,136,104,48,.34,-.28);
  // Subtle translucent glass-marble glow shadow near upper-center
  oval(c,216,196,34,34,radial(c,206,186,38,'#eaffff99','#7adff755','#308eb500'));
  // ~92 sparkling tiny white/aqua carbonated micro-bubbles
  for(let i=0;i<92;i++){
   let bx=range(56,376),by=range(64,368),br=range(1.4,7.8);
   oval(c,bx,by,br,br,radial(c,bx-br*.3,by-br*.3,br*1.2,'#ffffffcc','#c8f6ff55','#6cd5f733'),'#ffffff99',.8);
   if(br>3.4)oval(c,bx-br*.32,by-br*.32,br*.28,br*.22,'#ffffffff');
  }
  c.restore();
  texture=4;break;
 }
 case 40:{
  // 猫耳相机: retro pastel-pink & cream toy camera + cat ears + strap loop + big iridescent lens
  // Right strap loop with real transparent cutout slot
  shadow(c,8,8,3,'rgba(64,32,42,.42)');
  rect(c,338,186,34,54,9,lin(c,338,186,372,240,'#e8b8a4','#b07168','#6e3d3a'));clearSh(c);
  c.save();c.globalCompositeOperation='destination-out';rect(c,349,198,12,30,5,'#fff');c.restore();
  rect(c,349,198,12,30,5,null,'#78484066',1.2);
  // Two cute triangular cat ears on top
  for(let [ex,s] of [[144,-1],[288,1]]){
   local(c,ex,142,s*.08,()=>{
    shadow(c,10,9,3,'rgba(64,32,42,.38)');
    let ear=[-46,6,'Q',-32,-56,-6,-72,'Q',2,-77,10,-70,'Q',34,-50,46,6,'Z'];
    shape(c,ear,lin(c,-36,-64,36,4,'#fffcf5','#ece0d2','#bfa998'),'#a88e80',1.6);clearSh(c);
    let inner=[-24,2,'Q',-16,-36,-1,-49,'Q',12,-38,24,2,'Z'];
    shape(c,inner,radial(c,-4,-22,42,'#ffd9e4','#ed8faa','#c25978'));
    shine(c,-12,-34,10,5,.48,-.6);
   });
  }
  // Top-left gold shutter button
  shadow(c,6,5,2,'rgba(64,32,12,.38)');
  rect(c,104,120,42,20,7,lin(c,104,120,146,140,'#fff5c4','#ebb342','#9c600e'));clearSh(c);
  // Main retro rounded camera body
  shadow(c,18,16,5,'rgba(56,24,38,.48)');
  rect(c,86,136,260,194,32,lin(c,86,136,86,330,'#fffbf4','#f0e5d9','#e89ab5','#c96486'));clearSh(c);
  c.save();rect(c,86,136,260,194,32,'#ffffff00');c.clip();
  // Cream upper deck vs pastel-pink textured lower body
  c.fillStyle=lin(c,86,136,86,198,'#fffdf7','#f3ebe0','#d7c6b6');c.fillRect(84,134,264,66);
  c.fillStyle=lin(c,86,200,86,332,'#ffcbd9','#ea90ae','#c25b7e');c.fillRect(84,200,264,136);
  // Subtle leatherette grain on pink lower half
  for(let i=0;i<260;i++)oval(c,range(90,342),range(204,326),range(.8,2.2),range(.8,1.8),pick(['#ffdbe633','#963b5a2e']));
  // Delicate stitched trim line
  shape(c,[86,200,346,200],null,'#8b435a55',2.2);
  shape(c,[86,203,346,203],null,'#ffffff88',1.5);
  shine(c,132,148,74,10,.62,0);
  c.restore();
  rect(c,86,136,260,194,32,null,'#ffffffaa',1.8);
  // Top-right sky-blue flash viewfinder window
  rect(c,284,151,44,32,7,lin(c,284,151,328,183,'#e8e2e8','#998fa0','#5e5366'));
  rect(c,289,156,34,22,4,lin(c,289,156,323,178,'#e5f9ff','#74beeb','#2e5585'));
  shine(c,300,162,9,4,.85,-.3);
  // Raised pink cat-paw emblem bottom-right
  local(c,304,282,0,()=>{
   oval(c,0,0,26,25,'#fff5f8cc','#c97c9866',1.1);
   oval(c,0,5,10,8,'#ef8eab');
   for(let [tx,ty] of [[-10,-5],[-4,-10],[4,-10],[10,-5]])oval(c,tx,ty,3.6,4.2,'#ef8eab');
  });
  // Big centerpiece multi-ring metallic camera lens with iridescent cyan-purple-magenta glass
  local(c,216,236,0,()=>{
   shadow(c,14,12,4,'rgba(44,18,34,.5)');
   oval(c,0,0,79,79,radial(c,-22,-26,112,'#fffefc','#d4ccd6','#7e7286','#4b4156','#c9bec9'));clearSh(c);
   oval(c,0,0,69,69,'#262230','#e8dfe8',1.8);
   // Subtle focus ring knurl ticks
   ring(c,0,0,64,32,(x,y,a)=>shape(c,[cos(a)*59,sin(a)*59,cos(a)*68,sin(a)*68],null,'#59526688',2));
   oval(c,0,0,58,58,radial(c,-16,-18,80,'#f4dce6','#9c8ea3','#4b3f57'));
   // Deep cosmic dark glass lens cavity with richer multi-layered prism optics
   oval(c,0,0,51,51,radial(c,-12,-14,58,'#3b2b75','#141236','#04050e'));
   c.save();oval(c,0,0,50,50);c.clip();
   // Iridescent cyan-purple-magenta-gold optical coating arcs
   shape(c,[-38,-6,'C',-24,-42,18,-44,38,-14],null,'#7cf6ffcc',10);
   shape(c,[-34,10,'C',-14,40,24,38,36,8],null,'#ff82d4aa',8.5);
   shape(c,[-42,2,'Q',0,-26,44,4],null,'#bd88ff99',6.5);
   shape(c,[-24,-28,'Q',4,-12,28,-30],null,'#fff2a866',3.2);
   oval(c,0,0,26,26,radial(c,-6,-7,28,'#262458','#09091a'));
   oval(c,0,0,20,20,null,'#7ef6ff55',1.3);
   oval(c,0,0,11,11,radial(c,-3,-3,13,'#a8ffff88','#5b8cff33','#00000000'));
   // Studio catchlight window reflections
   shine(c,-19,-20,18,8.5,.96,-.62);
   shine(c,18,17,8.5,4.2,.78,-.58);
   oval(c,-6,-26,3.4,2.5,'#ffffffff');
   oval(c,24,-10,2.4,2.4,'#c8ffffdd');
   c.restore();
  });
  texture=9;break;
 }
 case 41:{
  // 果冻水母: glowing translucent cyan-lavender-periwinkle jelly bell dome + sleepy eyes + 6 flowing wavy tentacles
  // Soft ambient bioluminescent aura behind bell
  oval(c,216,204,158,148,radial(c,216,196,158,'#7cf7fa52','#9a88ff36','#4050b800'));
  // 6 flowing wavy translucent jelly tentacles hanging beneath (drawn on c so mesh stretches them!)
  const tent=[[146,-46,162,.6],[168,-26,174,-.5],[196,-12,184,.4],[236,12,184,-.4],[264,26,174,.5],[286,46,162,-.6]];
  c.save();c.lineCap='round';c.lineJoin='round';
  for(let [tx,dx,len,ph] of tent){
   let p=[tx,232,'C',tx+dx*.4+sin(ph)*16,232+len*.34,tx+dx*.8-sin(ph)*20,232+len*.68,tx+dx*.55+sin(ph)*10,232+len];
   shape(c,p,null,'#6c5ee055',18);
   shape(c,p,null,lin(c,tx,232,tx+dx*.55,232+len,'#88fff8cc','#a492ffaa','#78d8ff66','#c294ff22'),12);
   shape(c,p,null,'#e8ffffb8',4.2);
   // Tiny glowing bead along each tentacle
   oval(c,tx+dx*.4+sin(ph)*8,232+len*.5,3.5,3.5,'#efffffcc');
  }
  c.restore();
  // Translucent scalloped glowing jellyfish bell dome
  let dome=[102,226,'C',98,128,148,92,216,92,'C',284,92,334,128,330,226,
   'Q',302,248,274,230,'Q',245,252,216,232,'Q',187,252,158,230,'Q',130,248,102,226,'Z'];
  shape(c,dome,radial(c,184,142,175,'#f0fffff0','#8cfaf5e0','#7bb6ffdb','#a478f5d6','#604cb8c8'),'#c8ffffaa',2.2);
  c.save();path(c,dome);c.clip();
  // Crystal-jelly internal iridescent facet shimmers
  shape(c,[138,146,192,118,228,158,176,184,'Z'],'#d6ffff38');
  shape(c,[224,116,288,152,258,202,214,174,'Z'],'#e8b8ff38');
  shape(c,[146,204,202,178,242,226,162,238,'Z'],'#90fff230');
  // Soft inner glowing lower rim
  shape(c,[104,224,'Q',162,244,216,228,'Q',270,244,328,224],null,'#c0fff8cc',8);
  // Shimmering internal stardust dots & tiny 4-point sparkles
  for(let i=0;i<26;i++){
   let sx=range(128,304),sy=range(112,224),sr=range(1.2,3.4);
   oval(c,sx,sy,sr,sr,pick(['#ffffffdd','#a6ffffcc','#f4c8ffbb']));
  }
  for(let [kx,ky,kr] of [[168,142,7],[266,154,6],[208,124,5],[252,196,5.5]]){
   star(c,kx,ky,kr,4,'#ffffffea');
  }
  // Adorable sleepy dark eyes & soft rosy blush cheeks
  c.lineCap='round';
  shape(c,[174,188,'Q',185,198,196,188],null,'#251b4fdd',4.2);
  shape(c,[236,188,'Q',247,198,258,188],null,'#251b4fdd',4.2);
  oval(c,168,204,13,7,'#ff9ed478');
  oval(c,264,204,13,7,'#ff9ed478');
  // Subtle cute tiny smile
  shape(c,[210,196,'Q',216,203,222,196],null,'#2d235e99',2.4);
  // Glossy jelly top-left dome reflection crescent
  shine(c,164,132,46,20,.65,-.45);
  c.restore();
  texture=5;break;
 }
 default: if(typeof drawExtraFood==='function'&&typeof extraMeta!=='undefined'&&extraMeta[id]){texture=drawExtraFood(c,b,id);break}
 }
 return texture
}
