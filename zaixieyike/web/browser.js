const mini=false,douyin=false,api=null,$=id=>document.getElementById(id);
function read(k){try{return localStorage.getItem('squeeze.'+k)}catch(_){}}
function write(k,v){try{localStorage.setItem('squeeze.'+k,v)}catch(_){}}
// Release the backing store as soon as an offscreen layer is discarded.
// Waiting for GC can exhaust Safari's canvas budget after rapid switches.
function releaseCanvas(){
 if(this.width)this.width=0;
 if(this.height)this.height=0
}
function makeCanvas(){
 const canvas=document.createElement('canvas');
 canvas.dispose=releaseCanvas;
 return canvas
}
