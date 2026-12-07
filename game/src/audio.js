// Synthesized sound: whistle, kick thumps, a rising crowd bed and a goal roar,
// all made with the Web Audio API — no audio files, so the game stays offline.
// Audio starts lazily on the first user gesture; staged screenshots stay silent.

export function createAudio() {
  let ctx = null;
  let master = null;
  let crowdGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startCrowdBed();
    return true;
  }

  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function startCrowdBed() {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(2);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 640;
    filter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.035;
    source.connect(filter).connect(crowdGain).connect(master);
    source.start();
  }

  function swell(amount, seconds) {
    if (!ctx || !crowdGain) return;
    const now = ctx.currentTime;
    crowdGain.gain.cancelScheduledValues(now);
    crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
    crowdGain.gain.linearRampToValueAtTime(amount, now + 0.12);
    crowdGain.gain.exponentialRampToValueAtTime(0.035, now + seconds);
  }

  function whistle(times = 1, long = false) {
    if (!ensure()) return;
    for (let i = 0; i < times; i += 1) {
      const start = ctx.currentTime + i * 0.28;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 2350;
      const gain = ctx.createGain();
      const dur = long ? 0.7 : 0.16;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.02);
      gain.gain.setValueAtTime(0.06, start + dur - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    }
  }

  function thump(strength = 1) {
    if (!ensure()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.1);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function goalRoar() {
    if (!ensure()) return;
    swell(0.34, 3.2);
    whistle(0);
  }

  return { unlock: ensure, whistle, thump, goalRoar, swell };
}
