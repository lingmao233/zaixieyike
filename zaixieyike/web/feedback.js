let level=Number(read('level')||2),soundOn=read('sound')!=='0',failed=false;
if(![0,1,2,3].includes(level))level=2;
let lastBuzz=-1e5,lastCrack=-1e5,lastPress=-1e5,nextRub=-1e5,nextChip=0,beatLog=[],pending=[];
const soundChoices=mini?['关','轻声','标准']:['关','轻声','标准','响亮'];
function savedSoundLevel(){
 const v=Number(read('volume'));
 return Number.isInteger(v)&&v>0&&v<soundChoices.length?v:2
}
let soundLevel=soundOn?savedSoundLevel():0;
const hasVibrate=!mini&&typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';
const isIos=!mini&&typeof navigator!=='undefined'&&(/iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
const hapticKick={x:0,y:0,scale:0,ring:0,rx:216,ry:216};
let iosSwitchEl=null,lastIosPulse=-1e5;
let bank={},miniPoolOrder=[],audioOptSet=false,isDevtoolsCached=null;

function isWechatDevtools(){
 if(!mini)return false;
 if(isDevtoolsCached!==null)return isDevtoolsCached;
 try{if(api&&api.getDeviceInfo&&api.getDeviceInfo().platform==='devtools'){isDevtoolsCached=true;return true}}catch(_){}
 try{if(api&&api.getSystemInfoSync&&api.getSystemInfoSync().platform==='devtools'){isDevtoolsCached=true;return true}}catch(_){}
 isDevtoolsCached=false;return false
}
function touchPoolMru(id){
 const i=miniPoolOrder.indexOf(id);
 if(i>=0)miniPoolOrder.splice(i,1);
 miniPoolOrder.push(id)
}
function destroyAudioPool(){
 for(let a of Object.values(bank))try{if(a.stop)a.stop();if(a.destroy)a.destroy()}catch(_){}
 bank={};miniPoolOrder=[]
}

// A switch can produce system feedback on some iPhones. It is deliberately
// optional. Its synthetic click must never unlock audio or take keyboard focus.
function iosPulse(){
 if(!isIos||hasVibrate||!level||iosSwitchEl===false||Date.now()-lastIosPulse<85)return;
 try{
  if(!iosSwitchEl){
   const input=document.createElement('input');
   if(!('switch' in input)){iosSwitchEl=false;return}
   input.type='checkbox';input.setAttribute('switch','');
   input.setAttribute('aria-hidden','true');input.tabIndex=-1;
   input.style.cssText='position:fixed;left:-9999px;opacity:0;pointer-events:none';
   document.body.appendChild(input);iosSwitchEl=input
  }
  lastIosPulse=Date.now();iosSwitchEl.click()
 }catch(_){}
}
function gamepadRumble(gain){
 try{
  if(mini||typeof navigator==='undefined'||typeof navigator.getGamepads!=='function')return;
  const pads=navigator.getGamepads()||[];
  for(let gp of pads){
   const act=gp&&gp.vibrationActuator;
   if(act&&typeof act.playEffect==='function'){
    act.playEffect('dual-rumble',{duration:Math.round(14+gain*22),strongMagnitude:clamp(gain*.72),weakMagnitude:clamp(gain*.92)})?.catch?.(()=>{})
   }
  }
 }catch(_){}
}

function getHapticStatusText(){
 if(!level)return '震动已关。按压和回弹动画仍会保留。';
 if(mini||hasVibrate)return '按下时轻震，破壳时短震。实际强度随设备而异。';
 if(isIos)return 'iPhone 网页的触感取决于系统与浏览器，部分设备只有画面反馈。';
 return '当前设备使用画面反馈，连接兼容手柄后可震动。'
}

// The legacy mini-game player uses its own on-disk sound files.
function playMini(key,volume){
 if(!api?.createInnerAudioContext)return 0;
 if(!audioOptSet&&api.setInnerAudioOption){
  audioOptSet=true;
  try{api.setInnerAudioOption({obeyMuteSwitch:false})}catch(_){}
 }
 const id=key+(bank[key]?.paused===false?'1':'');
 if(!bank[id]){
  if(miniPoolOrder.length>=10){
   const old=miniPoolOrder.shift();
   bank[old]?.destroy?.();delete bank[old]
  }
  const sound=api.createInnerAudioContext();
  sound.src='sound/'+id+'.wav';sound.onError?.(()=>{});
  bank[id]=sound
 }
 touchPoolMru(id);
 const snd=bank[id];
 snd.stop?.();snd.volume=clamp(volume*(soundLevel===1?.65:1));
 snd.play();
 return snd.duration*1000||180
}
function prime(){
 if(soundOn&&!mini)playback.unlock()
}
function setSound(i){
 if(!mini)playback.stop(0);
 soundLevel=i;soundOn=i!==0;write('sound',+soundOn);
 if(soundOn){
  write('volume',i);
  prime();
  sfx('snap',mini ? .56 : .86)
 }
 else if(!mini)playback.configureSession(false);
 else destroyAudioPool()
}
function pushBeat(v,now=Date.now()){
 beatLog.push([now,clamp(v,.2,1)]);
 if(beatLog.length>28)beatLog.shift()
}

// Source family and pitch. A change of material changes the actual recording,
// including on extended and DIY toys. All times and pitch shifts are bounded.
const materialSounds={
 shell:['shell',1],wax:['shell',.92],carapace:['shell',.84],
 snap:['snap',1],nut:['snap',.84],crisp:['snap',.97],ice:['snap',1.14],
 crystal:['snap',1.21],pearl:['snap',1.09],bite:['snap',.93],peel:['crumb',.87],
 crust:['crumb',.85],flake:['crumb',1.08],bread:['crumb',.91],crumb:['crumb',1],
 foam:['crumb',.94],puff:['crush',1.04],sparkle:['chip',1.21],fizz:['chip',1.12],
 pop:['pop',1.07],tea:['juice',1.12],fruit:['juice',.91],citrus:['juice',1.09],
 juice:['juice',1],squish:['cream',1.08],mochi:['cream',.86],milk:['cream',1],
 jelly:['cream',1.16],cream:['knead',.94],yolk:['knead',1.05],honey:['knead',.85],
 syrup:['knead',.91],slime:['knead',1],stretch:['knead',.83],
 down:['press',.95],up:['lift',1]
};
function sfx(key,volume=1,options={}){
 if(!soundOn||!key)return 0;
 if(mini)return playMini(options.original||key,volume);
 const [family,base]=materialSounds[key]||[key,1];
 const tint=1+(((index*17)%11)-5)*.007;
 const length=playback.play(family,volume,{...options,pitch:base*tint*(options.pitch||1)});
 if(length)pushBeat(volume*.82);
 return length
}
function synthClick(){sfx('chip',.55,{pitch:1.19,original:'snap'})}
function synthTear(){sfx('bag',.67,{original:'peel'})}
function synthClink(vol=.36){sfx('knock',vol,{pitch:1.33,original:'down'})}
function synthShake(kind){
 const grain=kind==='seasalt'||kind==='glitter';
 sfx(grain?'chip':kind==='crumble'?'crumb':'bag',grain?.26:.29,
     {priority:0,pitch:grain?1.22:.95,original:'crumb'})
}

function stopFeedback(){
 const vibrating=lastBuzz>0;
 pending=[];beatLog=[];nextChip=0;nextRub=lastCrack=lastPress=lastBuzz=-1e5;
 hapticKick.x=hapticKick.y=hapticKick.scale=hapticKick.ring=0;
 if(mini){
  for(let a of Object.values(bank))try{a.stop?.()}catch(_){}
 }else{
  playback.stop(document.hidden?0:.008);
  if(vibrating&&hasVibrate)try{navigator.vibrate(0)}catch(_){}
 }
}
function rubSound(power,now,contact){
 if(now<nextRub||!broken)return;
 // An untouched shard elsewhere in the pouch should not make the liquid
 // under this finger crunch. Full flakes matter more than coated crumbs.
 let grit=0;
 const finger=contact||fingers.values().next().value;
 if(hard&&finger){
  for(const s of stuckShards){
   const d=(s.x-finger.x)**2+(s.y-finger.y)**2;
   if(d<72*72)grit+=(1-d/(72*72))*(s.tier?.42:1)*(1-.75*s.gooCoat);
   if(grit>=3)break
  }
 }
 const visc=diyState.viscosity;
 const rate=(visc===0?1.1:visc===2?.91:1)*(.9+.22*power);
 // Fragments soften as they are ground into the filling. No looping clip
 // continues on a stationary finger, and the trailing voice fades on lift.
 const crunchy=grit>.25&&(opened<3||Math.random()<min(.89,grit*.4));
 const volume=(.33+.52*power)*(hard&&!crunchy ? .73 : 1);
 const key=crunchy?'crush':recipe.rub;
 const length=sfx(key,volume,{channel:'rub',priority:0,pitch:rate,original:recipe.rub});
 nextRub=now+clamp(length*(.79-.24*power),crunchy?168-46*power:86,231)
}
function fire(strength,now){
 lastBuzz=now;
 // Visual recoil always responds; physical vibration still obeys the 震动 toggle.
 let gain=clamp(strength*(level?[0,.57,1,1.39][level]:.82),.16,1);
 beatLog.push([now,gain]);if(beatLog.length>28)beatLog.shift();
 // Tactile recoil impulse & ripple anchor for visual haptic feedback.
 let fx=216,fy=216;
 if(typeof fingers!=='undefined'&&fingers&&fingers.size>0){
  const fp=fingers.values().next().value;
  if(fp&&Number.isFinite(fp.x)&&Number.isFinite(fp.y)){fx=fp.x;fy=fp.y}
 }
 const ang=Math.atan2(fy-216,fx-216);
 const kickMag=gain*3.1;
 hapticKick.rx=fx;hapticKick.ry=fy;
 hapticKick.x=clamp(hapticKick.x+cos(ang)*kickMag*.62+(Math.random()-.5)*gain*1.5,-5.8,5.8);
 hapticKick.y=clamp(hapticKick.y+sin(ang)*kickMag*.62+gain*2.1,-5.8,5.8);
 hapticKick.scale=max(hapticKick.scale,clamp(gain*.014,.004,.014));
 hapticKick.ring=max(hapticKick.ring,clamp(gain));
 if(!level||failed)return;
 if(mini){
  if(isWechatDevtools())return;
  const fail=()=>{if(!failed){failed=true;notify('设备暂不支持短震，保留音效和画面反馈')}};
  try{
   if(!api.vibrateShort)return fail();
   if(douyin)api.vibrateShort({fail});
   else api.vibrateShort({type:gain>.77?'heavy':gain>.42?'medium':'light',fail:()=>api.vibrateShort({fail})})
  }catch(_){fail()}
  return
 }
 // Dispatch one physical impulse, independent of the audio preference.
 if(hasVibrate){
  const ms=Math.round(6+gain*22);
  try{
   if(strength>.72)navigator.vibrate([ms,14,Math.round(ms*.55)]);
   else navigator.vibrate(ms)
  }catch(_){try{navigator.vibrate(ms)}catch(_2){}}
 }else{
  gamepadRumble(gain);
  if(gain>.5)iosPulse()
 }
}
// Strong impulses take precedence over fine friction. Never replay a backlog.
function interval(){
 return (mini&&douyin?[90,97,60,46]:[90,76,45,36])[level||2]
}
function buzz(strength,delay=0){
 let now=Date.now(),gap=interval();
 if(!delay&&now-lastBuzz>=gap){fire(strength,now);return}
 let when=max(now+delay,lastBuzz+gap),p=pending.find(v=>abs(v.when-when)<gap);
 if(p)p.strength=max(strength,p.strength);else pending.push({when,strength})
}
function tickFeedback(now){
 let ready=0,gap=interval();
 pending=pending.filter(p=>{if(now-p.when>115)return false;if(now>=p.when&&now-lastBuzz>=gap){ready=max(ready,p.strength);return false}return true});
 if(ready)fire(ready,now)
}
function feedback(event,power=1,contact){
 const now=Date.now();
 if(event==='press'){
  if(now-lastPress<32)return;
  lastPress=now;
  const p=contact||fingers.values().next().value;
  const fresh=hard&&p&&scene.data[texel(p.x,p.y)+3]>96&&
    scene.tiles[cellIndexHi[limitX(p.y)*S+limitX(p.x)]].state!==2;
  const touchVolume=fresh ? (mini ? .5 : .29) : .44;
  sfx(fresh?'knock':'press',touchVolume,{priority:2,original:'down'});
  buzz(.26);iosPulse()
 }else if(event==='crack'){
  const gap=now-lastCrack;
  if(gap<42)return;
  lastCrack=now;
  const first=opened===1,full=first||power>=1;
  const crispy=hard||['crisp','crust','flake','bite','nut','snap','wax'].includes(recipe.hit);
  const key=mode==='peach'?'fruit':recipe.hit;
  if(crispy){
   if(full&&(first||gap>215)){
    if(!mini){
     playback.stop(.008,'rub');
     playback.stop(.008,'squeeze');
     playback.stop(.008,'fracture')
    }
    sfx(key,first?1:.80,{priority:3,channel:'fracture'});
    // Keep the small chips and rubbing out of the first snap's quiet gap.
    nextChip=now+(first?167:119);
    nextRub=max(nextRub,now+(first?215:137));
    buzz(first?1:.74);
    if(level>1&&first)buzz(.38,61)
   }else if(now>=nextChip){
    // A run of fractures sounds like a cascade. Keep the large attack for
    // the first split, then let smaller flakes tail off through the paste.
    const density=clamp(1-opened/26,.42,1);
    sfx('chip',(.32+.27*power)*density*(.83+Math.random()*.28),{priority:2,original:key});
    nextChip=now+65+Math.random()*64;
    buzz(.42*power)
   }
  }else{
   const bubble=key==='pop';
   if(full){
    sfx(key,bubble?.68:.81,{priority:2});
    nextRub=max(nextRub,now+120)
   }else if(gap>116)rubSound(.42,now);
   buzz((bubble?.76:.45)*power)
  }
 }else if(event==='squeeze'){
  if(now>=nextRub){
   sfx(recipe.rub,.49,{channel:'squeeze',priority:1});nextRub=now+155;
   buzz(.27)
  }
 }else if(event==='rub'){
  if(now-lastCrack>96&&now-lastStretch>92)buzz(power*(hard?.83:.56));
  rubSound(power,now,contact)
 }else if(event==='release'&&fingers.size<=1){
  if(!mini)playback.stop(.038,'rub');
  // A tap can end before the minimum interval between impulses. Keep its
  // primary fracture pulse, but cancel trailing friction and aftershocks.
  pending=pending.filter(p=>p.strength>=.6&&p.when-now<=80);
  if(now-lastPress>110&&now-lastCrack>(hard?240:82)){
   sfx('up',.31,{priority:0});
   if(now-lastBuzz>interval())buzz(.15)
  }
 }else if(event==='hold'&&level>1&&now-lastBuzz>162)buzz(.14)
}
function beat(c,x,y,now){
 const dark=typeof darkItems!=='undefined'&&typeof index!=='undefined'&&darkItems.has(index);
 const tick=dark?'#6be8f233':'#78593428',bar=dark?'#6be8f2':'#195649',head=dark?'#ff7c9d':'#b84229';
 c.save();c.translate(x,y);
 for(let i=-10;i<=10;i++){c.fillStyle=tick;c.fillRect(i*9,-3,1,6)}
 for(let [time,v] of beatLog){let dx=(now-time)*.102;if(dx<97){c.fillStyle=bar;c.fillRect(-dx,-4-v*6,2,8+v*12)}}
 c.fillStyle=head;c.fillRect(0,-11,1,22);oval(c,.5,0,2.5,2.5,head);c.restore()
}
