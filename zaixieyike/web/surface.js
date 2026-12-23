// The kernel is embedded so local files, the PWA and the WebView share
// exactly the same renderer without a network fetch or worker round trip.
const surfaceKernel=(()=>{
 if(mini||typeof WebAssembly==='undefined')return null;
 try{
  const decode=data=>Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
  const vector=decode(/* surface-simd.wasm */ '');
  const simd=WebAssembly.validate(vector);
  const bytes=simd?vector:decode(/* surface.wasm */ '');
  const wasm=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  const view=(key,Type,size)=>new Type(wasm.memory.buffer,wasm[key].value,size);
  const image=new ImageData(view('pixels',Uint8ClampedArray,S*S*4),S,S);
  const source=view('source',Uint8ClampedArray,S*S*16);
  const insideView=view('inside',Uint8ClampedArray,S*S*4);
  const shellImage=new ImageData(source,S*2,S*2);
  const lut=view('grainLut',Float32Array,131072);
  lut.set(roughSum,65536);
  for(let i=0;i<65536;i++)lut[i]=roughFine[i]+.75*roughCoarse[i];
  const seeds=view('cells',Float32Array,1024*10),stats=view('cells',Int32Array,1024*10);
  function grain(c,d,rs,intensity,shell){
   const target=shell?source:insideView;
   target.set(d);
   wasm.grain(rs,intensity,shell?1:0);
   if(shell){
    c.putImageData(shellImage,0,0);
    return source
   }
   // The user can recolour the filling. Keep a pristine copy for reset.
   d.set(target);
   return d
  }
  function tessellate(points,step,nx){
   for(const p of points){
    const i=p.idx*10;
    seeds[i]=p.x;seeds[i+1]=p.y;seeds[i+2]=p.weight
   }
   wasm.tessellate(step,nx);
   for(const p of points){
    const i=p.idx*10;
    p.minX=stats[i+3];p.maxX=stats[i+4];p.minY=stats[i+5];p.maxY=stats[i+6];
    p.cx=stats[i+7];p.cy=stats[i+8];p.count=stats[i+9]
   }
  }
  const base=view('base',Uint8ClampedArray,S*S*4);
  const state=view('state',Uint8Array,1024),loose=view('loose',Uint8Array,1024);
  let onGPU=false;
  const gpu=createSurfaceGPU({
   art:view('source',Uint8Array,S*S*16),base:view('base',Uint8Array,S*S*4),
   inside:view('inside',Uint8Array,S*S*4),fracture:view('fracture',Uint8Array,S*S*4),
   fields:view('fields',Float32Array,S*S*3),pack:wasm.packFields,state,loose,
   onLoss(){
    if(!onGPU)return;
    onGPU=false;bodyReady=false;
    if(scene&&broken)rebuild(Date.now());
    wake()
   }
  });
  const traits={egg:1,bar:2,mint:2,nuts:4,snow:8,potato:16,bun:32,camera:64,
                boba:128,tea:128,lotus:256,jelly:4096};
  const shine={chicken:.16,tanghulu:.16,cornrib:.16,melon:.2,ikura:.2,ramune:.2,taro:.11,jelly:.22};
  let flags,cover,glint,dent,overBudget=0,interpolated=false;
  function material(){
   gpu.invalidate();onGPU=false;
   if(scene.data!==source){source.set(scene.data);scene.data=source}
   insideView.set(inside);
   flags=(traits[mode]||0)|(hard?512:0)|(getActiveDiy(index).innerImg?1024:0);
   if(['boba','tea','berries','fried','honey','wine','ikura'].includes(mode))flags|=2048;
   cover=hard||['potato','spiral','palm','bun'].includes(mode)?0:
         mode==='berries'?.88:mode==='peach'?.91:1;
   glint=shine[mode]||0;
   dent=mode==='bun'?.29:recipe.flex>.8?.18:.115;
   overBudget=0;interpolated=false;
   wasm.downsample();
  }
  function paint(now){
   if(!bodyReady){
    loose.fill(0);
    state.fill(0);
    out32.set(base32);dirtyBlock.fill(0)
   }
   for(const tile of scene.tiles)state[tile.idx]=tile.state;
   const snow=snowTime?clamp((now-snowTime-105)/570):0;
   const wet=diyState.viscosity===0?.86:diyState.viscosity===2?1.18:1.05;
   if(gpu.draw(flags,snow,(now*.004)%TAU,wet,dent,cover,glint)){
    onGPU=bodyReady=true;interpolated=false;return
   }
   if(onGPU){out32.set(base32);dirtyBlock.fill(0);onGPU=false}
   // Reserve time for input, physics, the pouch and compositing. Only lower
   // the sampling rate if shading actually exceeded its budget. Keep the
   // decision stable during a drag and resolve to full detail on release.
   const moving=fingers.size?now-lastAction<520:ghosts.length&&now-lastAction<320;
   const fast=overBudget>=2&&(moving||pockets.length||now+120<activeUntil);
   const t=performance.now();
   wasm.paint(flags,index,opened,snow,(now*.004)%TAU,wet,dent,cover,glint,fill[0],fill[1],fill[2],fast?1:0);
   body.c.putImageData(image,0,0);
   if(!fast&&overBudget<2){
    overBudget=performance.now()-t>5.5?overBudget+1:0
   }
   interpolated=!!fast;
   bodyReady=true
  }
  return {view,image,base,material,paint,grain,tessellate,splat:wasm.splat,coat:wasm.coat,gpu,simd,
          get canvas(){return onGPU?gpu.canvas:body.el},
          get needsResolve(){return interpolated}}
 }catch(_){
  // CSP can forbid WebAssembly, and some WebViews reject WASM-backed ImageData.
  return null
 }
})();
function gridBuffer(name,Type,size){
 return surfaceKernel&&name?surfaceKernel.view(name,Type,size):new Type(size)
}
