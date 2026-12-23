// Optional tilt. Keep all readings on device and request iOS permission
// synchronously in the opt-in click. Never ask at launch or on a squeeze.
const tilt=(()=>{
 const control=$('tiltControl'),toggle=$('tiltToggle'),reset=$('tiltReset'),help=$('tiltHelp');
 const supported=window.isSecureContext&&typeof window.DeviceOrientationEvent!=='undefined';
 const waiting='保持静止，正在校准…';
 let enabled=false,listening=false,neutral=null,deadline=0,attempt=0;
 let x=0,y=0,lastX=0,lastY=0;
 const deadZone=v=>abs(v)<.045?0:clamp(Math.sign(v)*(abs(v)-.045)*2.6,-1,1);
 function readTilt(e){
  if(!listening||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  const rad=Math.PI/180,angle=(screen.orientation?.angle??window.orientation??0)*rad;
  const a=sin(e.gamma*rad)*cos(e.beta*rad),b=sin(e.beta*rad);
  const dx=a*cos(angle)+b*sin(angle),dy=b*cos(angle)-a*sin(angle);
  if(!neutral||angle!==neutral.angle){
   clearTimeout(deadline);
   neutral={dx,dy,angle};
   lastX=x=lastY=y=0;
   help.textContent='捏破后倾斜手机，流心和弹珠会跟着动。校准可重设水平位置。';
   reset.hidden=false;
   return
  }
  x+=(deadZone(dx-neutral.dx)-x)*.28;
  y+=(deadZone(dy-neutral.dy)-y)*.28;
  if(abs(x)<.005)x=0;
  if(abs(y)<.005)y=0;
  if(abs(x-lastX)+abs(y-lastY)<.045)return;
  lastX=x;lastY=y;
  if(!drops.length&&!marble)return;
  // One change of angle imparts a bounded impulse. A phone held still
  // must not keep the physics and canvas running indefinitely.
  activeUntil=max(activeUntil,Date.now()+1050);
  wake()
 }
 function pause(){
  clearTimeout(deadline);
  if(listening)window.removeEventListener('deviceorientation',readTilt);
  listening=false;neutral=null;lastX=x=lastY=y=0
 }
 function calibrate(){
  clearTimeout(deadline);
  neutral=null;lastX=x=lastY=y=0;
  reset.hidden=true;help.textContent=waiting;
  deadline=setTimeout(()=>stop('没有收到传感器数据。可继续用手指揉捏。'),3500)
 }
 function sync(){
  if(!enabled||!playing()){pause();return}
  if(listening)return;
  listening=true;
  calibrate();
  window.addEventListener('deviceorientation',readTilt,{passive:true})
 }
 function stop(message){
  attempt++;enabled=false;pause();
  reset.hidden=true;toggle.disabled=false;
  toggle.setAttribute('aria-pressed','false');
  toggle.classList.remove('active');
  toggle.textContent='开启';help.textContent=message
 }
 if(supported){
  control.hidden=false;
  reset.onclick=calibrate;
  toggle.onclick=async()=>{
   if(enabled){stop('已关闭倾斜感应。');return}
   const ticket=++attempt;
   toggle.disabled=true;
   try{
    if(typeof DeviceOrientationEvent.requestPermission==='function'){
     const permission=await DeviceOrientationEvent.requestPermission();
     if(ticket!==attempt)return;
     if(permission!=='granted'){stop('未获运动与方向访问权限。可继续用手指揉捏。');return}
    }
    enabled=true;toggle.disabled=false;
    toggle.setAttribute('aria-pressed','true');
    toggle.classList.add('active');toggle.textContent='关闭';
    sync()
   }catch(_){stop('当前浏览器无法开启感应。可继续用手指揉捏。')}
  };
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',pause);
  window.addEventListener('pageshow',sync)
 }
 return {pause,sync,get x(){return x},get y(){return y},get enabled(){return enabled}}
})();
