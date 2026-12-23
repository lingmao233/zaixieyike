// The original files stay untouched. Pitch down just the body of thin
// recordings at build time. Keep a little of the original fracture at its
// original position, so the contact, crack and scattered pieces still line up.
// Entries are [body speed, dry level]. The longest two shell families already
// have separate low and high layers and should keep their authored timing.
const voicing = {
  shells:[.32,.39], marble:[.31,.28], beads:[.34,.42],
  ring:[.42,.12], glass:[.48,.4], clink:[.66,.39], chalk:[.56,.51],
  sugar:[.42,.4], candy:[.45,.34], wax:[.48,.48], thin:[.45,.43],
  cocoa:[.68,.47], nut:[.50,.43], nori:[.48,.46], wrapper:[.53,.5],
  flaky:[.56,.54], crisps:[.51,.53], fried:[.65,.52], rice:[.55,.5],
  chips:[.55,.55], crumb:[.69,.53], ice:[.7,.6], snow:[.6,.51],
  soda:[.42,.44], fizz:[.66,.48], spritz:[.53,.5], skin:[.45,.43],
  sticky:[.54,.46], melon:[.56,.58], peel:[.62,.57], camera:[.64,.52],
  bubble:[.85,0], boba:[.88,0], pull:[.76,.5]
};

// Windowed sinc for fractional source positions. This only upsamples.
function sample(x, t) {
  const start = Math.floor(t);
  if (t === start) return x[start];
  let sum = 0, weight = 0;
  for (let i = start-11; i <= start+12; i++) {
    const a = Math.PI * (t-i);
    const w = (Math.sin(a)/a) * (.5+.5*Math.cos(a/12));
    sum += (x[i] || 0)*w;
    weight += w;
  }
  return sum / weight;
}

function energy(x, span) {
  let sum = 0, best = 0;
  for (let i=0; i<x.length; i++) {
    sum += x[i]*x[i];
    if (i >= span) sum -= x[i-span]*x[i-span];
    best = Math.max(best, sum);
  }
  return best;
}

export function master(family, bytes, rate) {
  if (!Object.hasOwn(voicing,family)) return bytes;
  const [speed,dry] = voicing[family];
  const x = Float64Array.from({length:bytes.length/2}, (_,i)=>bytes.readInt16LE(i*2));
  const y = new Float64Array(x.length);
  const fade = Math.min(.24*x.length, .03*rate);
  let peak = 0;
  for (let i=0; i<x.length; i++) {
    const env = Math.min(1, (x.length-1-i)/fade);
    y[i] = x[i]*dry + sample(x,i*speed)*env;
    peak = Math.max(peak,Math.abs(y[i]));
  }
  // Match the weight of each take without clipping its leading edge.
  const span = Math.round(rate*.05);
  const gain = Math.min(30000/peak, Math.sqrt(energy(x,span)/energy(y,span)));
  const out = Buffer.alloc(bytes.length);
  for (let i=0; i<y.length; i++) out.writeInt16LE(Math.round(gain*y[i]), i*2);
  return out;
}
