// The first canvas is the host's visible surface. All later canvases are layers.
const mini=true,api=douyin?tt:wx,screenCanvas=api.createCanvas();
function makeCanvas(){return api.createCanvas()}
function read(k){try{let v=api.getStorageSync('squeeze.'+k);return v===''||v==null?undefined:String(v)}catch(_){}}
function write(k,v){try{api.setStorageSync('squeeze.'+k,String(v))}catch(_){}}
