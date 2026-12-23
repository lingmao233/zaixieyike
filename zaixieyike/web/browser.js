const mini=false,douyin=false,api=null,$=id=>document.getElementById(id);
function read(k){try{return localStorage.getItem('squeeze.'+k)}catch(_){}}
function write(k,v){try{localStorage.setItem('squeeze.'+k,v)}catch(_){}}
function makeCanvas(){return document.createElement('canvas')}
