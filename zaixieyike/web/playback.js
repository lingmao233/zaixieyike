// Web Audio belongs to the page, not to a particular toy. A change of recipe
// only releases its voices. Keep decoded PCM and the hardware output warm.
const playback = (() => {
 const voices = new Set(), buffers = new Map(), lastTake = new Map();
 const media = [], urls = new Map();
 let ctx = null, output = null, activated = false, unlocked = false, retry = false;
 let clockTime = -1, clockSeen = 0, resumeSince = 0, probe = 0, lastUnlock = -Infinity;
 let away = false, sessionType, failedAt = -Infinity, stalls = 0, mediaUntil = 0;
 const now = () => performance.now();
 const audible = () => soundOn && !away && !document.hidden;

 function configureSession(enable) {
  try {
   const session = navigator.audioSession;
   if (!session) return;
   if (enable && session.type !== 'playback') {
    sessionType ??= session.type;
    session.type = 'playback';
   } else if (!enable && sessionType != null) {
    session.type = sessionType;
    sessionType = undefined;
   }
  } catch (_) { /* Audio Session is optional. */ }
 }

 function retire(voice, fade = .008) {
  if (!voices.delete(voice)) return;
  const {src, gain} = voice;
  try {
   const t = src.context.currentTime;
   if (fade && src.context.state === 'running') {
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + fade);
    src.stop(t + fade);
   } else {
    src.stop();
    src.disconnect();
    gain.disconnect();
   }
  } catch (_) { /* The context may already have been closed by the OS. */ }
 }

 function stop(fade = .008, channel) {
  for (const v of voices) if (!channel || channel === v.channel) retire(v, fade);
  for (const m of media) if (!channel || channel === m.channel) m.audio.pause();
 }

 function dropContext() {
  const old = ctx;
  clearTimeout(probe);
  probe = 0;
  stop(0);
  if (old) {
   old.onstatechange = null;
   try { output?.disconnect(); } catch (_) {}
   try { if (old.state !== 'closed') old.close().catch(() => {}); } catch (_) {}
  }
  ctx = output = null;
  unlocked = retry = false;
  clockTime = -1;
  resumeSince = 0;
  lastUnlock = -Infinity;
  buffers.clear();
 }

 // Some versions of iOS report "running" while currentTime is frozen. A
 // timer can flag this, but only a new gesture may replace the audio graph.
 function observeClock() {
  if (ctx.currentTime !== clockTime) {
   if (clockTime >= 0 && ctx.currentTime > clockTime) stalls = 0;
   clockTime = ctx.currentTime;
   clockSeen = now();
   retry = false;
   return false;
  }
  return now() - clockSeen > 240;
 }

 function monitor() {
  if (probe || !ctx) return;
  probe = setTimeout(() => {
   probe = 0;
   if (!ctx || !audible()) return;
   if (ctx.state === 'running' && !observeClock()) return;
   if (ctx.state !== 'running' && resumeSince && now() - resumeSince < 250) {
    monitor();
    return;
   }
   // Don't replay gestures from a phone call or stale audio on resume.
   stop(0);
   retry = true;
  }, 300);
 }

 function resume(c) {
  if (!resumeSince) resumeSince = now();
  const failed = () => { if (ctx === c && c.state !== 'running') retry = true; };
  try { c.resume()?.catch(failed); } catch (_) { failed(); }
 }

 // A tap and a crack can land in the same sample. Keep single quiet clips
 // linear, round only the top of the sum, and avoid lookahead on the attack.
 const masterGain = 1.10;
 function limit(x) {
  const hot = Math.abs(x) - .49;
  return hot <= 0 ? x : Math.sign(x) * (.49 + .21 * Math.tanh(hot / .21));
 }
 let ceilingCurve;
 function connectOutput(c) {
  output = c.createGain();
  try {
   const ceiling = c.createWaveShaper();
   if (!ceilingCurve) {
    ceilingCurve = Float32Array.from({length:4097}, (_,i) => limit((i - 2048) / 512));
   }
   ceiling.curve = ceilingCurve;
   // Smooth the saturation between samples when supported. Keep the
   // ceiling itself on WebViews that only support the default resolution.
   try { ceiling.oversample = '2x'; } catch (_) {}
   ceiling.connect(c.destination);
   output.gain.value = masterGain / 4;
   output.connect(ceiling);
  } catch (_) {
   output.gain.value = .74;
   output.connect(c.destination);
  }
 }

 function open() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || now() < mediaUntil || now() - failedAt < 800) return;
  try {
   try { ctx = new AC({latencyHint: 'interactive'}); } catch (_) { ctx = new AC(); }
   const c = ctx;
   connectOutput(c);
   c.onstatechange = () => {
    if (c !== ctx || !activated) return;
    if (c.state === 'running') {
     resumeSince = 0;
     observeClock();
    } else {
     unlocked = false;
     if (c.state === 'closed') retry = true;
     else if (audible() && !resumeSince) resume(c);
    }
   };
   observeClock();
  } catch (_) {
   failedAt = now();
   dropContext();
  }
 }

 function prepare() {
  // Opening an output device can block the main thread for several frames.
  // Do this work in idle time, keeping the graph suspended and the platform
  // audio session untouched. Only a gesture may resume or start a source.
  if (ctx || activated || !audible()) return;
  open();
  if (!ctx) return;
  if (ctx.state === 'running') {
   try { ctx.suspend()?.catch(() => {}); } catch (_) {}
  }
  try {
   for (const action of ['touch','open']) {
    const cue = materialCue(index, action);
    const choices = foleyTakes[cue.layers[0][0]];
    choices.forEach((id, take) => buffer(voiceSample(id, cue, take)));
   }
  } catch (_) { /* Retry lazily on a gesture. */ }
 }

 function unlock(onTouchEnd = false) {
  if (!audible()) return;
  if (!activated) {
   activated = true;
   failedAt = -Infinity;
   clockTime = -1;
  }
  configureSession(true);
  if (ctx) {
   const frozen = ctx.state === 'running' && observeClock();
   if (ctx.state === 'closed' || frozen || retry ||
       (ctx.state !== 'running' && resumeSince && now() - resumeSince > 250)) {
    // If even a fresh graph failed to start, give HTML audio a chance.
    // Never enter a creation loop when the OS refuses audio output.
    if (++stalls >= 2) {
     mediaUntil = now() + 5000;
     stalls = 0;
    }
    dropContext();
   }
  }
  if (!ctx) open();
  if (!ctx) return;
  // Pointer, touch and click often describe the same physical contact.
  // Retry on touchend even for a very short tap (important on Safari).
  if (!onTouchEnd && now() - lastUnlock < 18) return;
  lastUnlock = now();
  // Both calls must be in the trusted event stack, including touchend on
  // Safari. Never await resume(), which may remain pending indefinitely.
  if (ctx.state !== 'running') resume(ctx);
  if (!unlocked || ctx.state !== 'running') {
   try {
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    s.connect(output);
    s.onended = () => s.disconnect();
    s.start(0);
    unlocked = true;
   } catch (_) { retry = true; }
  }
  monitor();
 }

 function pause() {
  // The OS can pause a healthy context for minutes. No clock probe or
  // incomplete resume attempt should span that gap.
  away = true;
  clearTimeout(probe);
  probe = resumeSince = 0;
  clockTime = -1;
  unlocked = false;
  stop(0);
 }

 function foreground() {
  away = false;
  if (!activated || !ctx || !audible()) return;
  configureSession(true);
  if (clockTime < 0 && ctx.state === 'running') observeClock();
  if (ctx.state !== 'closed' && ctx.state !== 'running') resume(ctx);
  monitor();
 }

 function buffer({id, pcm, rate}) {
  if (buffers.has(id)) return buffers.get(id);
  const b = ctx.createBuffer(1, pcm.length, rate);
  b.getChannelData(0).set(pcm);
  if (buffers.size >= 64) buffers.delete(buffers.keys().next().value);
  buffers.set(id, b);
  return b;
 }

 // HTML audio is a last resort for WebViews without a usable AudioContext.
 // Some mobile players ignore element.volume. Bake the requested gain
 // into the local WAV. Quantize it to bound cache churn while dragging.
 function mediaUrl({id, pcm, rate}, gain) {
  const step = Math.round(gain * 32);
  const key = id + ':' + step;
  if (urls.has(key)) return urls.get(key);
  const size = pcm.length * 2;
  const bytes = new Uint8Array(44 + size), view = new DataView(bytes.buffer);
  for (const [offset, label] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']]) {
   for (let i=0; i<label.length; i++) bytes[offset+i] = label.charCodeAt(i);
  }
  for (const [offset, value] of [[4,36+size],[16,16],[20,65537],[24,rate],
                                  [28,rate*2],[32,1048578],[40,size]]) {
   view.setUint32(offset, value, true);
  }
  const scale = masterGain * step / 32;
  for (let i=0; i<pcm.length; i++) {
   view.setInt16(44 + 2*i, Math.round(limit(pcm[i] * scale) * 32767), true);
  }
  if (urls.size >= 64) {
   for (const [oldKey, url] of urls) {
    if (media.some(v => v.audio.src === url)) continue;
    URL.revokeObjectURL(url);
    urls.delete(oldKey);
    break;
   }
  }
  const url = URL.createObjectURL(new Blob([bytes], {type:'audio/wav'}));
  urls.set(key, url);
  return url;
 }

 function playMedia(clip, gain, rate, channel, priority) {
  if (typeof Audio === 'undefined') return;
  try {
   let v = media.find(v => v.audio.paused);
   if (!v && media.length < 3) {
    v = {audio:new Audio()};
    media.push(v);
   }
   if (!v) v = media.find(v => v.priority <= priority);
   if (!v) return;
   v.channel = channel;
   v.priority = priority;
   const a = v.audio;
   a.pause();
   a.src = mediaUrl(clip, gain);
   try { a.preservesPitch = false; } catch (_) {}
   try { a.playbackRate = rate; } catch (_) {}
   a.play()?.catch(() => {});
  } catch (_) { /* A browser can disallow both playback paths. */ }
 }

 function play(key, volume, {channel='action', priority=1, pitch=1, cue, variant} = {}) {
  const choices = foleyTakes[key];
  if (!audible() || !choices) return 0;
  // A tone comparison must replay the same take with identical timing
  // variation. Keep its state separate from the game's non-repeating takes.
  const route = cue ? cue.id : key;
  let take, jitter=1;
  if (variant != null) {
   take = variant % choices.length;
  } else {
   const last = lastTake.get(route);
   take = Math.floor(Math.random() * (choices.length - (last == null ? 0 : 1)));
   if (last != null && take >= last) take++;
   jitter = .975 + Math.random()*.05;
  }
  const clip = voiceSample(choices[take], cue, take);
  const gain = clamp(volume) * (soundLevel === 1 ? .39 : soundLevel === 3 ? 1.34 : 1);
  const rate = voiceRate(pitch * (cue?.pitch || 1) * jitter);
  if (!ctx || ctx.state === 'closed') unlock();
  if (!ctx) {
   playMedia(clip, gain, rate, channel, priority);
  } else {
   if (voices.size >= 6) {
    let victim;
    for (const v of voices) if (!victim || v.priority < victim.priority) victim = v;
    if (victim.priority > priority) return 0;
    retire(victim);
   }
   try {
    const src = ctx.createBufferSource(), amp = ctx.createGain();
    src.buffer = buffer(clip);
    src.playbackRate.value = rate;
    amp.gain.value = gain;
    src.connect(amp);
    amp.connect(output);
    const voice = {src, gain:amp, channel, priority};
    src.onended = () => {
     voices.delete(voice);
     src.disconnect();
     amp.disconnect();
    };
    src.start(0);
    voices.add(voice);
    monitor();
   } catch (_) {
    retry = true;
    playMedia(clip, gain, rate, channel, priority);
   }
  }
  if (variant == null) lastTake.set(route, take);
  return 1000 * clip.pcm.length / (clip.rate * rate);
 }

 if (!mini) {
  window.addEventListener('load', () => {
   if (window.requestIdleCallback) requestIdleCallback(prepare, {timeout:650});
   else setTimeout(prepare, 0);
  }, {once:true});
  const gesture = e => {
   if (!e.isTrusted || !audible()) return;
   if (e.type === 'keydown' && (e.repeat || !['Space','Enter','ArrowLeft','ArrowRight','KeyR'].includes(e.code))) return;
   unlock(e.type === 'touchend');
  };
  for (const ev of ['pointerdown','touchstart','touchend','pointerup','click','keydown']) {
   window.addEventListener(ev, gesture, {capture:true, passive:true});
  }
  document.addEventListener('visibilitychange', () => {
   if (document.hidden) pause();
   else foreground();
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', foreground);
  window.addEventListener('focus', foreground);
 }
 return {play, stop, unlock, pause, foreground, configureSession,
         get context() { return ctx; }, get active() { return voices.size; }};
})();
