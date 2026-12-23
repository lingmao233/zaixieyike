// Embedded PCM keeps the HTML playable without a server or an external request.
const recordings = /* recordings */ {};
const rawSamples = new Map(), mixes = new Map();
const tones = {
 deep:  {label:'低沉', centre:2150, high:-9, speed:.84, max:.94},
 soft:  {label:'柔和', centre:2600, high:-5.5, speed:.94, max:1.04},
 crisp: {label:'清脆', centre:3300, high:-2, speed:1, max:1.16}
};
let soundTone=read('tone');
if (!Object.keys(tones).includes(soundTone)) soundTone='soft';

function voiceRate(pitch) {
 const tone=tones[soundTone];
 // Fast rubbing used to push an already bright material up a second time.
 return clamp(tone.speed + (pitch-1)*(pitch>1 ? .54 : .76), .72, tone.max);
}

// One high shelf when decoding a take. Share it across all toys and both
// players. No additional nodes, lookahead or repeated work during a drag.
function shapeTone(pcm, rate, id) {
 const tone=tones[soundTone];
 // Full shell takes retain the original timing and top end at build time.
 const high=/^(shell|snap)\d/.test(id) ? tone.high*1.3 : tone.high;
 const centre=tone.centre;
 const a=10**(high/40), w=2*Math.PI*centre/rate;
 const c=Math.cos(w), d=Math.sqrt(2*a)*Math.sin(w);
 const p=a+1, m=a-1, den=p-m*c+d;
 const b0=a*(p+m*c+d)/den, b1=-2*a*(m+p*c)/den, b2=a*(p+m*c-d)/den;
 const a1=2*(m-p*c)/den, a2=(p-m*c-d)/den;
 let s1=0,s2=0;
 for(let i=0;i<pcm.length;i++){
  const x=pcm[i], y=b0*x+s1;
  s1=b1*x-a1*y+s2;
  s2=b2*x-a2*y;
  pcm[i]=y
 }
}
function samplePCM(id){
 const saved=rawSamples.get(id);
 if(saved?.tone===soundTone)return saved.pcm;
 const bytes=atob(recordings[id]),pcm=new Float32Array(bytes.length/2);
 for(let i=0;i<pcm.length;i++){
  let word=bytes.charCodeAt(i*2) + 256*bytes.charCodeAt(i*2+1);
  pcm[i]=(word>=32768?word-65536:word)/32768
 }
 shapeTone(pcm,sampleRates[id],id);
 rawSamples.set(id,{tone:soundTone,pcm});
 return pcm
}

// The long shell takes are at 44.1 kHz and small details at 22.05 kHz.
// Always mix at the higher of the input rates. No fetch, decodeAudioData,
// or extra audio graph on a touch, even for the HTMLAudio path.
function voiceSample(id, cue, take) {
 if (!cue) return {id:soundTone+':'+id, pcm:samplePCM(id), rate:sampleRates[id]};
 const name = soundTone + ':' + cue.id + '-' + take;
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
  const lead = frames(6);
  let sum = 0, peak = 0, contact = 0, top = 0;
  for (let i=0; i<pcm.length; i++) {
   const square = pcm[i]*pcm[i];
   if (i===lead) contact=top;
   if (square>top) top=square;
   sum += square;
   if (i>=width) sum -= pcm[i-width]*pcm[i-width];
   if (sum>peak) peak=sum;
  }
  // Keep a faint initial brush audible when the main filling swells
  // much later. Don't trim or move the other pulses to close the gap.
  if (contact>0 && contact<top*.04) {
   const lift = Math.min(2.5,.2*Math.sqrt(top/contact))-1;
   const fade = frames(10);
   for (let i=0; i<lead+fade; i++) pcm[i]*=1+lift*Math.min(1,(lead+fade-i)/fade);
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
