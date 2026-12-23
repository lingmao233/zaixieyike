// Embedded PCM keeps the HTML playable without a server or an external request.
const recordings = /* recordings */ {};
const rawSamples = new Map(), mixes = new Map();
function samplePCM(id){
 if(rawSamples.has(id))return rawSamples.get(id);
 const bytes=atob(recordings[id]),pcm=new Float32Array(bytes.length/2);
 for(let i=0;i<pcm.length;i++){
  let word=bytes.charCodeAt(i*2) + 256*bytes.charCodeAt(i*2+1);
  pcm[i]=(word>=32768?word-65536:word)/32768
 }
 rawSamples.set(id, pcm);
 return pcm
}

// The long shell takes are at 44.1 kHz and small details at 22.05 kHz.
// Always mix at the higher of the input rates. No fetch, decodeAudioData,
// filters or extra audio graph on a touch, even for the HTMLAudio path.
function voiceSample(id, cue, take) {
 if (!cue) return {id, pcm:samplePCM(id), rate:sampleRates[id]};
 const name = cue.id + '-' + take;
 if (mixes.has(name)) return mixes.get(name);
 const parts = cue.layers.map(([family, gain, start=0, cut=Infinity], i) => {
  const choices = foleyTakes[family];
  const clip = choices[(take+i) % choices.length];
  return {pcm:samplePCM(clip), rate:sampleRates[clip], gain, start, cut};
 });
 const rate = Math.max(...parts.map(p => p.rate));
 const frames = ms => Math.round(ms*rate/1000);
 let size = 0;
 for (const p of parts) {
  p.begin = frames(p.start);
  p.size = Math.min(frames(p.cut), p.pcm.length*(rate/p.rate));
  size = Math.max(size, p.begin + p.size);
 }
 const pcm = new Float32Array(size);
 for (const p of parts) {
  const x = p.pcm, fade = frames(10);
  const sameRate = p.rate === rate;
  for (let i=0; i<p.size; i++) {
   const j = i >> 1;
   const sample = sameRate ? x[i] : i%2 ? .5*(x[j] + (x[j+1] || 0)) : x[j];
   pcm[p.begin+i] += sample * p.gain * Math.min(1,(p.size-1-i)/fade);
  }
 }
 // Give quiet, isolated takes a modest lift. Use a single gain for the
 // whole gesture, preserving the gaps between attacks and the natural tail.
 if (cue.target) {
  const width = Math.min(pcm.length,frames(50));
  let sum = 0, peak = 0;
  for (let i=0; i<pcm.length; i++) {
   sum += pcm[i]*pcm[i];
   if (i>=width) sum -= pcm[i-width]*pcm[i-width];
   if (sum>peak) peak=sum;
  }
  const gain = Math.min(1.4,cue.target/Math.sqrt(peak/width));
  if (gain>1) for (let i=0; i<pcm.length; i++) pcm[i]*=gain;
 }
 const clip = {id:name, pcm, rate};
 // Scrolling through all 200 toys should not pin every gesture in memory.
 if (mixes.size >= 48) mixes.delete(mixes.keys().next().value);
 mixes.set(name,clip);
 return clip;
}
