// Prepare just the next built-in toy. Never await the worker from an event
// handler. A cache miss, CSP restriction, or unavailable API uses makeArt().
const nextArt=(()=>{
 let worker=null,url=null,pending=false,ready=null,wanted=null,timer=0;
 let available=typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&
  typeof OffscreenCanvas.prototype.transferToImageBitmap==='function'&&
  !(navigator.deviceMemory&&navigator.deviceMemory<4);

 function release(){
  if(ready)for(const layer of ready.layers)layer.close();
  ready=null
 }
 function pause(){
  clearTimeout(timer);release();wanted=null;pending=false;
  if(worker)worker.terminate();
  if(url)URL.revokeObjectURL(url);
  worker=url=null
 }
 function disable(){available=false;pause()}
 function matches(a,b){return a&&b&&a.id===b.id&&a.thread===b.thread}
 function send(){
  if(!available||pending||!wanted||matches(ready,wanted))return;
  try{
   if(!worker){
    // The worker has a separate random seed and hit zones. Never expose any
    // imported image or localStorage data to it.
    const blob=new Blob([
     "'use strict';const mini=false,surfaceKernel=null;let index,D=2,bagOpen,diyState;\n",
     "function makeCanvas(w,h){return new OffscreenCanvas(w,h)}\n",
     $('artwork').textContent,"\n",makeArt.toString(),"\n",
     "self.onmessage=",renderNext.toString(),";"
    ],{type:'text/javascript'});
    url=URL.createObjectURL(blob);
    worker=new Worker(url);
    worker.onerror=disable;
    worker.onmessageerror=disable;
    worker.onmessage=({data})=>{
     pending=false;
     if(data.failed){disable();return}
     release();ready=data;
     if(!matches(ready,wanted)){release();send()}
    }
   }
   pending=true;
   worker.postMessage(wanted)
  }catch(_){disable()}
 }
 function schedule(){
  if(!available)return;
  clearTimeout(timer);
  const order=getBrowseOrder(),id=order[(order.indexOf(index)+1)%order.length];
  wanted=id<BUILTIN_COUNT?{id,thread:diyState.thread}:null;
  if(matches(ready,wanted))return;
  release();
  if(playing()&&wanted)timer=setTimeout(send,220)
 }
 function take(id){
  if(!matches(ready,{id,thread:diyState.thread}))return null;
  const cached=ready;ready=null;
  const [back,film,food]=cached.layers.map(el=>({el,scale:2}));
  seed=cached.seed;zones=cached.zones;
  return {back,film,food,baseFood:food,data:cached.data,inside:cached.inside}
 }
 function renderNext({data:job}){
  try{
   index=job.id;bagOpen=noPouch.has(index);diyState={thread:job.thread};
   const art=makeArt(index,D),inside=interior(index);
   const layers=[art.back,art.film,art.food].map(l=>l.el.transferToImageBitmap());
   self.postMessage({...job,seed,zones,layers,inside,data:art.data},[...layers,art.data.buffer,inside.buffer])
  }catch(_){self.postMessage({failed:true})}
 }
 document.addEventListener('visibilitychange',()=>document.hidden?pause():schedule());
 window.addEventListener('pagehide',pause);
 window.addEventListener('pageshow',schedule);
 return {schedule,take,pause,get id(){return ready?.id},get supported(){return available}}
})();
