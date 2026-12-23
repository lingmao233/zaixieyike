// WebGL stays offscreen. The existing 2D canvas draws the bag, fragments,
// toppings and fingers over this layer. No GPU readback in the render loop.
function createSurfaceGPU(buffers) {
 const source = /* surface.frag */ '';
 const vertex = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
 let canvas,gl,program,ready=false,dirty=true,status='idle';
 const uniforms={},textures={},stage=new Uint8Array(1024);

 function disable(reason) {
  ready=false;status=reason;
  if(canvas)canvas.dispose();
  if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
  gl=program=canvas=null;
 }
 function compile(type,src) {
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 function alloc(key,unit,w,h,internal,format,type,filter=gl.NEAREST) {
  gl.activeTexture(gl.TEXTURE0+unit);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D,1,internal,w,h);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program,key),unit);
  textures[key]={unit,w,h,format,type}
 }
 function send(key,data) {
  const {unit,w,h,format,type}=textures[key];
  gl.activeTexture(gl.TEXTURE0+unit);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,format,type,data)
 }
 function finish(parallel){
  if(!gl)return;
  try{
   if(parallel&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)){
    setTimeout(()=>finish(parallel),32);return
   }
   if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    const why=gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join(' ');
    disable('link: '+gl.getProgramInfoLog(program)+why);
    return
   }
   gl.useProgram(program);
   gl.disable(gl.DITHER);
   for(const name of ['flags','id','opened','snow','time','wetBoost','dentDepth','minCover','glint','filling']){
    uniforms[name]=gl.getUniformLocation(program,name)
   }
   const bytes=[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE];
   alloc('art',0,S*2,S*2,...bytes,gl.LINEAR);
   alloc('base',1,S,S,...bytes);
   alloc('inside',2,S,S,...bytes);
   alloc('fields',3,N,N*3,gl.RGBA32F,gl.RGBA,gl.FLOAT,gl.LINEAR);
   alloc('fracture',4,S,S,gl.RGBA8UI,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE);
   alloc('states',5,32,32,gl.R8UI,gl.RED_INTEGER,gl.UNSIGNED_BYTE);
   if(gl.getError()!==gl.NO_ERROR){disable('textures');return}
   ready=true;status='ready';
   // Trigger driver compilation without delaying a finger event.
   gl.drawArrays(gl.TRIANGLES,0,3)
  }catch(e){disable('setup: '+e.message)}
 }
 function init() {
  if(typeof WebGL2RenderingContext==='undefined'||!source){status='unsupported';return}
  try{
   canvas=makeCanvas();canvas.width=canvas.height=S;
   gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,
     premultipliedAlpha:true,preserveDrawingBuffer:true,failIfMajorPerformanceCaveat:true});
   if(!gl||!gl.getExtension('OES_texture_float_linear')){disable('unsupported');return}
   canvas.addEventListener('webglcontextlost',()=>{
    if(!gl)return;
    ready=false;status='lost';
    // Fall back for the lifetime of this page, even mid-gesture.
    buffers.onLoss()
   },{once:true});
   program=gl.createProgram();
   const ext=gl.getExtension('KHR_parallel_shader_compile');
   compile(gl.VERTEX_SHADER,vertex);compile(gl.FRAGMENT_SHADER,source);
   gl.linkProgram(program);status='compiling';
   setTimeout(()=>finish(ext),0)
  }catch(e){disable('init: '+e.message)}
 }
 function draw(flags,snow,time,wet,dent,cover,glint){
  if(!ready||gl.isContextLost())return false;
  try{
   if(dirty){
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    send('art',buffers.art);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    send('base',buffers.base);
    send('inside',buffers.inside);
    if(hard)send('fracture',buffers.fracture);
    gl.uniform1i(uniforms.flags,flags);gl.uniform1i(uniforms.id,index);
    gl.uniform1f(uniforms.dentDepth,dent);gl.uniform1f(uniforms.minCover,cover);
    gl.uniform1f(uniforms.glint,glint);
    if(gl.getError()!==gl.NO_ERROR){disable('upload');return false}
    dirty=false
   }
   buffers.pack(mode==='egg'&&opened>1?1:0);
   send('fields',buffers.fields);
   if(hard){
    for(let i=0;i<scene.tiles.length;i++)stage[i]=buffers.state[i]|(buffers.loose[i]<<2);
    send('states',stage)
   }
   gl.uniform1i(uniforms.opened,opened);
   gl.uniform1f(uniforms.snow,snow);gl.uniform1f(uniforms.time,time);
   gl.uniform1f(uniforms.wetBoost,wet);
   gl.uniform3f(uniforms.filling,fill[0],fill[1],fill[2]);
   gl.drawArrays(gl.TRIANGLES,0,3);
   return true
  }catch(e){disable('draw: '+e.message);return false}
 }
 window.addEventListener('load',()=>{
  if(window.requestIdleCallback)requestIdleCallback(init,{timeout:1100});
  else setTimeout(init,90)
 },{once:true});
 return {draw, invalidate(){dirty=true}, get canvas(){return canvas},get status(){return status}}
}
