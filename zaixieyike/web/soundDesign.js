// A material has both an outer pair and a pair for the exposed filling.
// The four inputs, gesture rhythm and spacing are authored in sound-design.tsv.
const soundDesigns = /* sound designs */ {};
function soundFor(id) {
 if (id < BUILTIN_COUNT) return soundDesigns[items[id][0]];
 // Custom toys may share their display name with a built-in. Use their actual
 // shell, viscosity and inclusions, independent of their name and picture.
 const spec = extraMeta[id];
 const shell = {
  wax:    ['wax', 'chips', 'split', 76],
  cookie: ['crust', 'crumb', 'crunch', 48],
  sugar:  ['sugar', 'glass', 'snap', 39]
 };
 const [hit, detail, motion, delay] = shell[spec.shellStyle] || shell.wax;
 const filling = ['water','custard','dough'][spec.viscosity];
 const grain = spec.bubbles ? 'bubble' : spec.sparkles ? 'marble' : ['swirl','pull','stretch'][spec.viscosity];
 return {hit, detail, filling, grain, motion, delay, pitch:[1.11,1,.91][spec.viscosity], caption:'自选脆壳·定制内芯'};
}

// Each row is [recording family, level, onset ms, optional cut length ms].
// Mix into a single voice. Secondary cracks cannot outlive a switch and
// don't consume voice slots when several fingers hit the toy together.
function materialCue(id, action) {
 const {hit:h, detail:d, filling:f, grain:g, motion, delay:t, pitch} = soundFor(id);
 let layers;
 switch (action) {
  case 'open':
   switch (motion) {
    case 'split':
     // The full shell recordings contain their own second fracture. Leave
     // the gap in front of it clear, then let the filling emerge quietly.
     layers = h==='shell'
      ? [[h,1],[d,.37,t+40,85],[f,.24,t+98,114],[g,.12,t+156,70]]
      : [[h,1],[d,.76,t],[f,.51,t+53],[g,.35,t+106,110]];
     break;
    case 'snap':   layers = [[h,1,0,125],[d,.86,t,115],[f,.42,t+33,139]]; break;
    case 'flake':  layers = [[h,.91],[d,.82,t],[g,.59,t*2.1],[d,.47,t*3.4,91],[f,.40,t*2.6]]; break;
    case 'crunch': layers = [[h,.97],[d,.79,t],[g,.56,t+41],[f,.48,t+87]]; break;
    case 'burst':  layers = [[h,1],[d,.84,t],[f,.72,t+25],[g,.36,t+83,102]]; break;
    case 'beads':  layers = [[h,1,0,121],[d,.86,t,125],[h,.67,t*1.82,95],[f,.60,t+31],[g,.48,t*2.3,83]]; break;
    case 'puff':   layers = [[h,.96],[d,.78,t],[f,.67,t+49],[g,.37,t+125,98]]; break;
    case 'bounce': layers = [[h,.98],[d,.77,t],[h,.49,t*1.94],[f,.59,t+45],[g,.31,t*2,97]]; break;
    case 'pull':   layers = [[h,.95],[d,.73,t],[f,.78,t+46],[g,.57,t+112,134]]; break;
    case 'pour':   layers = [[h,.93],[d,.8,t],[f,.7,t+24],[g,.51,t+95]]; break;
    case 'ice':    layers = [[h,.99],[d,.88,t],[g,.51,t+52],[f,.54,t+108]]; break;
    case 'chime':  layers = [[h,.89],[d,.86,t],[g,.54,t*1.7],[f,.56,t+102]]; break;
    case 'fizz':   layers = [[h,.98],[d,.79,t],[f,.74,t+54],[g,.49,t+159]]; break;
    default: throw Error('Unknown material motion ' + motion);
   }
   break;
  case 'touch':   layers = [[d,.49,0,36],[h,.35,5,46]]; break;
  case 'dent':    layers = [[f,.88,0,64],[g,.47,8,46]]; break;
  case 'chip':    layers = [[d,.87,0,79],[g,.53,t*.39,71]]; break;
  case 'collision':
   if (hasMarble(id)) layers = [['marble',.81,0,92],[d,.58,t*.22,77]];
   else if (recipes[id].mode==='melon') layers = [['ice',.79,0,89],[d,.54,22,81]];
   else layers = [[d,.78,0,71],[h,.51,12,59]];
   break;
  case 'grit':    layers = [[g,.83],[d,.73,19,80],[f,.56,t*.6],[g,.41,t+37,96]]; break;
  case 'rub':
   // A crumbling crust sheds more short flakes, a gel rebounds in a pair,
   // while a viscous pull holds the filling and releases the tack late.
   switch (motion) {
    case 'flake':  layers = [[g,.92,0,109],[f,.85,t*.62],[d,.37,t+41,86],[g,.54,t+96,110]]; break;
    case 'crunch': layers = [[g,.91],[d,.45,23,75],[f,.9,t],[g,.38,t+86,95]]; break;
    case 'snap':   layers = [[f,.97],[g,.87,t*.5,118],[d,.38,t+53,63]]; break;
    case 'split':  layers = [[f,1],[g,.78,t],[d,.33,t+35,91]]; break;
    case 'beads':  layers = [[f,.95],[g,.83,t*.5],[h,.55,t+36,88],[g,.38,t*1.5+32,71]]; break;
    case 'burst':  layers = [[f,.99],[g,.68,t*.4],[f,.49,t+51,141]]; break;
    case 'bounce': layers = [[f,.94],[g,.74,t],[f,.50,t*1.8,122]]; break;
    case 'puff':   layers = [[g,.71],[f,1,28],[g,.46,t+78,123]]; break;
    case 'pull':   layers = [[f,.98],[g,.84,t+21],[f,.33,t+79,105]]; break;
    case 'ice':    layers = [[g,.77],[f,.99,22],[d,.38,t+38,81]]; break;
    case 'chime':  layers = [[f,.95],[g,.81,t],[d,.43,t+83,119]]; break;
    case 'fizz':   layers = [[f,.96],[g,.68,44],['bubble',.50,t+87,90]]; break;
    case 'pour':   layers = [[f,.95],[g,.72,t*.71],[f,.48,t+37,121]]; break;
    default: throw Error('Unknown material motion ' + motion);
   }
   break;
  case 'squeeze': layers = [[g,.85],[f,.97,t*.51],[d,.29,t+32,70]]; break;
  case 'lift':    layers = [[g,.79,0,71],[f,.49,24,72]]; break;
  default: throw Error('Unknown sound action ' + action);
 }
 const target = action==='open' ? .205 : action==='rub' ? .172 : 0;
 return {id:id+'-'+action, pitch, layers, target};
}
