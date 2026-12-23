// Embedded PCM keeps the HTML playable without a server or an external request.
const recordings = /* recordings */ {};
function samplePCM(id){
 const bytes=atob(recordings[id]),pcm=new Float32Array(bytes.length/2);
 for(let i=0;i<pcm.length;i++){
  let word=bytes.charCodeAt(i*2) + 256*bytes.charCodeAt(i*2+1);
  pcm[i]=(word>=32768?word-65536:word)/32768
 }
 return pcm
}
