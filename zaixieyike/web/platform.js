const info=api.getWindowInfo?api.getWindowInfo():api.getSystemInfoSync(),W=info.windowWidth||info.screenWidth,H=info.windowHeight||info.screenHeight;
const safe=info.safeArea||{},ratio=min(2,info.pixelRatio||1);
let topInset=safe.top||info.statusBarHeight||0,lower=max(0,H-(safe.bottom||H));
try{topInset=max(topInset,api.getMenuButtonBoundingClientRect().bottom||0)}catch(_){}
screenCanvas.width=Math.round(W*ratio);screenCanvas.height=Math.round(H*ratio);
const ui=screenCanvas.getContext('2d'),U=min(W/S,(H-topInset-lower)/753),origin=(W-U*S)*.5,top=topInset/U,h=(H-lower-topInset)/U;
const cy=top+h*.48,hy=top+max(54,h*.087),fy=top+h-45,gy=cy+min(266,(fy-cy+178)*.5);
const ink='#3b2417',green='#185449',paperColor='#fff9e9',dw=Math.round(min(540,W*1.1)),dh=Math.round(dw*H/max(1,W)),desk=layer(1,dw,dh);
let screenMode='play',hidden=false,tab=0,scroll=0,controls=new Map(),pressed='',thumbs=new Map(),longTimer,deskDark=false,deskDarkBuf=null;
D=1.5;
ui.scale(ratio*U,ratio*U);ui.translate(origin/U,0);ui.lineJoin='round';ui.lineCap='round';
function isDark(){return typeof darkItems!=='undefined'&&darkItems.has(index)}
function getW2Order(){return typeof wave2Order!=='undefined'?wave2Order:Array.from({length:min(18,max(0,items.length-24))},(_,i)=>24+i)}
function getTabList(){
 const base=[
  {label:'脆皮',ids:()=>[0,1,2,3,4,5]},
  {label:'奶糯',ids:()=>[6,7,8,9,10,11]},
  {label:'果香',ids:()=>[12,13,14,15,16,17]},
  {label:'混搭',ids:()=>[18,19,20,21,22,23]},
  {label:'第二弹',ids:()=>getW2Order()}
 ];
 if(items.length>42)base.push({label:'新品',ids:()=>Array.from({length:items.length-42},(_,i)=>42+i)});
 return base
}
function getTabIds(t){
 const list=getTabList(),entry=list[clamp(t,0,list.length-1)];
 return entry?entry.ids():[]
}
function getBadgeLabel(id){
 if(id>=42&&typeof getSeriesForItem==='function'){const s=getSeriesForItem(id);if(s)return s.label}
 return id>=24?'第二弹':''
}
function textAt(s,x,y,size,col=ink,song=false){
 ui.textAlign='center';ui.textBaseline='middle';ui.fillStyle=col;
 ui.font='bold '+size+'px '+(song?'"Songti SC", serif':'"Heiti SC", "PingFang SC", sans-serif');ui.fillText(s,x,y)
}
function button(x,y,w,h,on=false,active=false){
 let dark=isDark();
 ui.save();shadow(ui,5,4,0,dark?'rgba(0,0,0,.4)':'rgba(78,42,13,.27)');
 let fill=on?(dark?lin(ui,x,y-h*.5,x,y+h*.5,'#2a8a98','#124f5b'):lin(ui,x,y-h*.5,x,y+h*.5,'#3c786c','#0d483e')):(dark?'#202b47':paperColor);
 let stroke=on?(dark?'#6be8f2':'#275246'):(dark?'#6be8f266':'#d4b998');
 rect(ui,x-w*.5,y-h*.5+(active?2:0),w,h,h*.5,fill,stroke,1.2);
 ui.restore()
}
function hudButton(x,y,name){
 let dark=isDark();
 button(x,y,57,57,false,pressed===name);
 local(ui,x,y-8,0,()=>{
 let col=name==='震动'&&!level?(dark?'#8faab5':'#977c65'):(dark?'#6be8f2':green);
 if(name==='图鉴'){
 shape(ui,[-12,-8,0,-6,12,-8,12,9,0,11,-12,9,'Z','M',0,-6,0,10,'M',-8,-2,-4,-1,'M',-8,3,-4,4],null,col,2.5);
 shape(ui,[5,-6,5,1,7,-1,8,1,8,-6],'#a53627')
 }else{
 rect(ui,-6,-10,12,21,3,null,col,2.4);
 shape(ui,[-10,-6,'Q',-14,0,-10,6,'M',10,-6,'Q',14,0,10,6],null,col,2.4);
 oval(ui,0,7,1,1,col);if(!level)shape(ui,[-12,10,12,-10],null,dark?'#ff8ba7':'#983419',2.4)
 }
 textAt(name,0,21,13.8,dark?'#e9fbff':ink)
 })
}
function syncDesk(){
 let dark=isDark();
 if(dark!==deskDark){
  deskDark=dark;
  if(dark&&typeof darkWood==='function'&&!deskDarkBuf){deskDarkBuf=layer(1,dw,dh);darkWood(deskDarkBuf)}
 }
}
function base(){
 syncDesk();
 ui.drawImage(deskDark&&deskDarkBuf?deskDarkBuf.el:desk.el,-origin/U,0,W/U,H/U)
}
function redraw(now){
 if(hidden)return;
 if(screenMode==='album'){albumPage();return}
 let dark=isDark(),w2=getW2Order();
 base();hudButton(70,hy,'图鉴');hudButton(362,hy,'震动');
 if(index<24){
 textAt(('0'+(index+1)).slice(-2)+'  /  24',216,hy-18,15,dark?'#b8dce8':'#735038');
 shape(ui,[161,hy-18,184,hy-18,'M',248,hy-18,271,hy-18],null,dark?'#6be8f266':'#866649',1)
 }else{
 let badge=getBadgeLabel(index);
 let sids=index>=42&&typeof getSeriesForItem==='function'&&getSeriesForItem(index)?getSeriesForItem(index).ids():w2;
 let pos=sids.indexOf(index);
 let bw=max(52,badge.length*11.5+10),bf=badge.length>=5?9.5:10.5;
 textAt('再捏一颗',162-max(0,(bw-52)*.45),hy-19,14.5,dark?'#d6f6fc':green,true);
 local(ui,229,hy-20,-.069,()=>{rect(ui,-bw*.5,-9,bw,18,3,'#a33d27','#ffcf9b');textAt(badge,0,0,bf,'#fffae0',true)});
 textAt(String(pos>=0?pos+1:1).padStart(2,'0')+' / '+sids.length,290+max(0,(bw-52)*.45),hy-19,12.5,dark?'#9adce8':'#735038',true)
 }
 let title=items[index][0],tsize=title.length>=7?23:title.length>=6?26:index<24?29:31;
 textAt(title,216,hy+13,tsize,dark?'#e9fbff':ink,true);
 if(index>=24&&typeof wave2Tags!=='undefined'&&wave2Tags[index]){
  let tx=216+min(108,title.length*tsize*.52+24);
  local(ui,tx,hy+12,-.08,()=>{
   rect(ui,-18,-9,36,18,3,dark?'#30182a99':'#fff6e2d9',dark?'#ff8ba7':'#ac3820',1.2);
   textAt(wave2Tags[index],0,0,11,dark?'#ff8ba7':'#ac3820',true)
  })
 }
 ui.save();ui.translate(0,cy-216);render(ui,ui,now);ui.restore();
 textAt(hint,216,gy,17.5,dark?'#d8f7fc':ink);
 if(index>=24){textAt('震动节奏',105,gy+35,13.5,dark?'#6be8f2':green);beat(ui,253,gy+35,now)}
 button(119,fy,133,55,false,pressed==='重捏');button(302,fy,182,55,true,pressed==='下一个');
 textAt('重捏',132,fy,21,dark?'#e9fbff':ink);textAt('下一个',282,fy,21,paperColor);
 shape(ui,[329,fy,350,fy,'M',342,fy-8,350,fy,342,fy+8],null,paperColor,2.7);
 ui.beginPath();ui.arc(87,fy,9,-2.29,2.7);paint(ui,null,dark?'#6be8f2':green,2.6);shape(ui,[79,fy-10,79,fy-3,86,fy-3],null,dark?'#6be8f2':green,2.6);
 if(screenMode==='settings')panel()
}
function notify(title){if(api.showToast)api.showToast({title,icon:'none',duration:1700})}
function showHint(){}
function refresh(){redraw(Date.now());wake()}
function playing(){return screenMode==='play'&&!hidden}
function panel(){
 ui.fillStyle='rgba(41,21,7,.42)';ui.fillRect(-origin/U,0,W/U,H/U);
 rect(ui,45,cy-146,342,292,24,paperColor);
 textAt('捏捏手感',216,cy-100,25,ink,true);
 for(let i=0;i<4;i++){
 let x=102+i*76;
 if(i===level)rect(ui,x-35,cy-67,70,43,22,green);
 textAt(['关','轻柔','标准','强烈'][i],x,cy-45,17,i===level?paperColor:ink)
 }
 textAt('音效',103,cy+20,17,ink,true);
 soundChoices.forEach((name,i)=>{
 const x=178+i*76,selected=i===soundLevel;
 if(selected)rect(ui,x-35,cy-1,70,43,22,green);
 textAt(name,x,cy+20,17,selected?paperColor:ink)
 });
 button(216,cy+94,260,48,true);textAt('完成',216,cy+94,19,paperColor)
}
const gridTop=top+143;
function albumPage(){
 let dark=isDark(),tabList=getTabList(),ids=getTabIds(tab);
 base();button(61,top+41,50,50);
 shape(ui,[65,top+32,56,top+41,65,top+50],null,dark?'#6be8f2':green,2.4);
 textAt('捏捏图鉴',216,top+41,28,dark?'#e9fbff':ink,true);
 let done=ids.filter(i=>tried.has(i)).length;
 let totalDone=[...tried].filter(i=>i>=0&&i<items.length).length;
 let scoreText=(tab===4?done+' / '+ids.length:totalDone+' / '+items.length);
 textAt(scoreText,358,top+41,scoreText.length>=9?12.5:14,dark?'#8beaf5':'#a33e26');
 let count=tabList.length,step=count>5?64:76,x0=216-(count-1)*step*.5;
 for(let i=0;i<count;i++){
 let x=x0+i*step;
 if(i===tab)rect(ui,x-step*.46,top+86,step*.92,43,22,dark?'#1f7784':green);
 textAt(tabList[i].label,x,top+107,count>5?14.5:17,tab===i?'white':(dark?'#bcdde6':ink))
 }
 ui.save();ui.beginPath();ui.rect(0,gridTop,S,H/U-gridTop);ui.clip();
 for(let j=0;j<ids.length;j++){
 let id=ids[j],x=36+j%2*184,y=gridTop+floor(j/2)*239-scroll;
 if(y+235<gridTop||y>H/U)continue;
 let cardDark=typeof darkItems!=='undefined'&&darkItems.has(id);
 let cardBg=dark?'#1c263e':paperColor;
 let cardStroke=id===index?(dark?'#6be8f2':green):(dark?'#6be8f244':'#cead89');
 rect(ui,x+2,y+2,173,228,14,cardBg,cardStroke,id===index?3:1);
 if(cardDark)rect(ui,x+6,y+12,165,165,10,'#171e31');
 if(!thumbs.has(id))thumbs.set(id,thumbnail(id));
 ui.drawImage(thumbs.get(id),x+3,y+12,171,171);
 if(id>=24&&typeof wave2Tags!=='undefined'&&wave2Tags[id]){
  local(ui,x+148,y+22,.08,()=>{
   rect(ui,-18,-9,36,18,3,dark?'#281626cc':'#fff8e6ea',dark?'#ff8ba7':'#ac3820',1);
   textAt(wave2Tags[id],0,0,10.5,dark?'#ff9ab2':'#ac3820',true)
  })
 }
 textAt(items[id][0],x+88,y+206,15,id===index?(dark?'#6be8f2':green):(dark?'#e9fbff':ink),true);
 if(tried.has(id)){
 oval(ui,x+160,y+206,9,9,'#a93822');
 shape(ui,[x+155,y+206,x+159,y+210,x+165,y+202],null,'white',1.7)
 }
 }
 ui.restore()
}
function selectTab(t){
 if(t!==tab)for(let [id,el] of thumbs){if(el.dispose)el.dispose();thumbs.delete(id)}
 tab=clamp(t,0,getTabList().length-1);scroll=0;albumPage()
}
function setLevel(i){
 level=i;write('level',i);failed=false;stopFeedback();buzz(.68);
 if(douyin&&level>1){
 let profile=level;
 setTimeout(()=>{if(!hidden&&level===profile&&screenMode==='settings')buzz(.46)},102);
 if(level===3)setTimeout(()=>{if(!hidden&&level===profile&&screenMode==='settings')buzz(.55)},179)
 }
 redraw(Date.now())
}
function command(x,y){
 if(screenMode==='settings')return '设置';
 if(screenMode==='album')return '图鉴页';
 if(abs(y-hy)<40)return x<115?'图鉴':x>317?'震动':'';
 if(abs(y-fy)<39)return x<191?'重捏':'下一个';
 return ''
}
function action(name,x,y){
 if(name==='图鉴'){cancelAll();screenMode='album';selectTab(index>=42?5:index>=24?4:floor(index/6))}
 else if(name==='图鉴页'){
 if(y<top+78&&x<104){screenMode='play';refresh()}
 else if(y>=top+80&&y<gridTop){
  let count=getTabList().length,step=count>5?64:76,x0=216-(count-1)*step*.5;
  selectTab(clamp(Math.round((x-x0)/step),0,count-1))
 }
 else if(y>=gridTop&&x>31&&x<398){
 let ids=getTabIds(tab);
 let j=floor((y-gridTop+scroll)/239)*2+(x>216?1:0);
 if(j>=0&&j<ids.length){screenMode='play';startGame(ids[j])}
 }
 }else if(name==='设置'){
 if(y<cy-146||y>cy+65){screenMode='play';refresh()}
 else if(abs(y-cy+45)<26)setLevel(clamp(Math.round((x-102)/76),0,3));
 else if(abs(y-cy-20)<26&&x>=140&&x<368)setSound(Math.round((x-178)/76))
 }else if(name==='震动'){setLevel(level?0:2);notify(level?'震动已开启 · 长按调整手感':'震动已关闭 · 长按调整手感')}
 else if(name==='重捏'||name==='下一个'){
 let w2=getW2Order(),extra=Array.from({length:max(0,items.length-42)},(_,i)=>42+i),order=[...w2,...extra,...Array.from({length:24},(_,i)=>i)],pos=order.indexOf(index);
 startGame(name==='重捏'?index:order[(pos+1)%order.length]);prime();sfx('down',.48);buzz(.34)
 }
 redraw(Date.now())
}
function touches(e,phase){
 let changed=e.changedTouches||e.touches||[];
 for(let a of changed){
 let id=a.identifier==null?0:a.identifier,x=((a.clientX==null?a.pageX:a.clientX)-origin)/U,y=(a.clientY==null?a.pageY:a.clientY)/U;
 let ctrl=controls.get(id);
 if(phase===0){
 let name=command(x,y);
 if(!name){if(playing())press(id,x,y-cy+216,a.force||.5);continue}
 ctrl={x,y,name,scroll};controls.set(id,ctrl);pressed=name;
 if(name==='震动')longTimer=setTimeout(()=>{if(!ctrl.moved&&controls.has(id)){ctrl.held=true;cancelAll();screenMode='settings';redraw(Date.now())}},480);
 redraw(Date.now())
 }else if(ctrl){
 if(hypot(ctrl.x-x,ctrl.y-y)>10)ctrl.moved=true;
 if(phase===1&&ctrl.name==='图鉴页'&&ctrl.y>gridTop){
 let rows=Math.ceil(getTabIds(tab).length/2);
 scroll=clamp(ctrl.scroll+ctrl.y-y,0,max(0,rows*239-(top+h-gridTop)+14));albumPage()
 }
 if(phase>=2){
 clearTimeout(longTimer);controls.delete(id);pressed='';
 if(phase===2&&!ctrl.moved&&!ctrl.held&&ctrl.name===command(x,y))action(ctrl.name,x,y);
 else redraw(Date.now())
 }
 }else{
 if(phase!==3&&Number.isFinite(x+y))move(id,x,y-cy+216,a.force||.5);
 if(phase>=2)lift(id,phase===3)
 }
 }
 if(phase===3){cancelAll();controls.clear();clearTimeout(longTimer);wake()}
}
api.onTouchStart(e=>touches(e,0));api.onTouchMove(e=>touches(e,1));api.onTouchEnd(e=>touches(e,2));api.onTouchCancel(e=>touches(e,3));
api.onHide(()=>{hidden=true;clearTimeout(longTimer);controls.clear();pressed='';cancelAll()});
api.onShow(()=>{hidden=false;if(scene){redraw(Date.now());wake()}});
wood(desk);startGame(0);prime()
