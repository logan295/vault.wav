/* Vault.wav musical mixer effects. Algorithmic equivalents, not hardware DSP emulation. */
class VaultA9Fx extends AudioWorkletProcessor {
  constructor(options) {
    super(); this.mode = options.processorOptions?.mode || 'beat'; this.s = {}; this.bpm = 120;
    this.size = Math.ceil(sampleRate * (this.mode === 'color' ? 1 : 8)) + 1;
    this.ring = [new Float32Array(this.size), new Float32Array(this.size)];
    this.capture = [new Float32Array(this.size), new Float32Array(this.size)];
    this.history = [new Float32Array(this.size), new Float32Array(this.size)]; this.historyPos = 0;
    this.osc = [new Float64Array(5), new Float64Array(5)]; this.oscLow = [0, 0]; this.oscHigh = [0, 0];
    this.low = [0, 0]; this.highLP = [0, 0]; this.f = [0, 0]; this.f2 = [0, 0];
    this.ap = [new Float64Array(4), new Float64Array(4)]; this.hold = [0, 0]; this.holdCount = 0;
    this.pos = 0; this.phase = 0; this.captureLength = 0; this.capturePos = 0; this.recorded = 0;
    this.processedFrames = 0; this.maxInput = 0; this.maxOutput = 0;
    this.seed = 136713; this.dead = false; this.previousOn = false; this.fade = 1; this.previousType = '';
    this.port.onmessage = ({ data }) => {
      if (data.type === 'barrier') {
        this.port.postMessage({ type: 'ack', id: data.id, diagnostic: { mode: this.mode, state: this.s, processedFrames: this.processedFrames, maxInput: this.maxInput, maxOutput: this.maxOutput } }); return;
      }
      if (data.type === 'dispose') { this.dead = true; return; }
      if (data.type === 'reset') { this.reset(); return; }
      if (data.type !== 'state') return;
      const next = data.state || {}, on = !!(next.enabled || next.padHeld);
      if (!this.previousType) this.fade = on ? 1 : 0;
      if (next.type !== this.previousType) { this.reset(true); this.previousType = next.type; this.previousOn = false; }
      const nextCaptureLength = Math.min(this.size - 1, Math.max(16, Math.round(this.seconds(next, data.bpm) * sampleRate)));
      if (on && (!this.previousOn || nextCaptureLength !== this.captureLength) && ['roll', 'tripletRoll', 'helix'].includes(next.type)) {
        this.captureLength = Math.min(this.size - 1, Math.max(16, Math.round(this.seconds(next, data.bpm) * sampleRate)));
        // Quantized captures read the just-completed grid phrase; free mode reads the latest phrase.
        const phase = Number.isFinite(data.beat) ? data.beat : 0;
        const beats = Math.max(1 / 16, Number(next.beats) || .5);
        const offset = next.quantize ? Math.floor((((phase % beats) + beats) % beats) * 60 / Math.max(30, data.bpm || 120) * sampleRate) : 0;
        for (let c = 0; c < 2; c++) for (let j = 0; j < this.captureLength; j++) this.capture[c][j] = this.history[c][(this.historyPos - this.captureLength - offset + j + this.size * 2) % this.size];
        this.capturePos = 0;
      }
      this.s = next; this.bpm = Math.max(30, Math.min(300, Number(data.bpm) || 120));
      // Reference musical phase is only used to correct drift, avoiding per-message modulation jumps.
      if (!this.previousOn && on && Number.isFinite(data.beat)) this.phase = data.beat * 60 / this.bpm;
      this.previousOn = on;
    };
  }
  reset(preserveHistory = false) {
    for (let c = 0; c < 2; c++) { this.ring[c].fill(0); this.capture[c].fill(0); this.ap[c].fill(0); this.low[c] = this.highLP[c] = this.f[c] = this.f2[c] = this.hold[c] = 0; }
    if (!preserveHistory) { this.history[0].fill(0); this.history[1].fill(0); this.historyPos = 0; }
    this.osc[0].fill(0); this.osc[1].fill(0); this.oscLow.fill(0); this.oscHigh.fill(0);
    this.captureLength = this.capturePos = this.pos = this.recorded = 0; this.holdCount = 0;
  }
  seconds(s, bpm) {
    const base = s.timeMode === 'manual' && s.type !== 'reverb' ? Math.max(.001, Math.min(32, (Number(s.manualTime) || 250) / 1000)) : 60 / Math.max(30, bpm || 120) * Math.max(1 / 16, Math.min(64, Number(s.beats) || .5));
    return s.padHeld && !['reverb', 'mobius'].includes(s.type) ? base * (.25 + 1.75 * (Number(s.padPosition) || 0)) : base;
  }
  read(c, delay) {
    const p = (this.pos - Math.max(1, Math.min(this.size - 2, delay)) + this.size) % this.size;
    const i = Math.floor(p), frac = p - i;
    return this.ring[c][i] * (1 - frac) + this.ring[c][(i + 1) % this.size] * frac;
  }
  noise() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; return this.seed / 2147483648; }
  process(inputs, outputs) {
    if (this.dead) return false;
    const input = inputs[0] || [], out = outputs[0]; if (!out?.[0]) return true;
    const s = this.s, color = this.mode === 'color', amount = Math.max(-1, Math.min(1, Number(s.amount) || 0)), a = Math.abs(amount);
    const param = Math.max(0, Math.min(1, Number(s.parameter) || 0));
    const on = !!(s.enabled || s.padHeld), type = s.type || (color ? 'filter' : 'echo');
    const isTail = type === 'delay' || type === 'echo' || type === 'pingPong' || type === 'spiral' || type === 'reverb';
    const seconds = this.seconds(s, this.bpm), period = Math.max(1, seconds * sampleRate), delay = Math.min(this.size - 2, period);
    const loCoeff = 1 - Math.exp(-2 * Math.PI * 250 / sampleRate), hiCoeff = 1 - Math.exp(-2 * Math.PI * 4000 / sampleRate);
    const feedback = color ? .18 + param * .72 : type === 'spiral' ? .72 : .48;
    for (let i = 0; i < out[0].length; i++) {
      const phase = (this.phase / seconds) % 1, lfo = .5 - .5 * Math.cos(phase * Math.PI * 2);
      const target = on ? 1 : 0; this.fade += (target - this.fade) * .008;
      if (color && this.holdCount-- <= 0) { this.holdCount = 1 + Math.floor(a * (2 + param * 60)); this.hold[0] = input[0]?.[i] || 0; this.hold[1] = (input[1] || input[0])?.[i] || 0; }
      for (let c = 0; c < 2; c++) {
        const candidate = (input[c] || input[0])?.[i] || 0;
        const raw = Number.isFinite(candidate) ? candidate : 0;
        this.maxInput = Math.max(this.maxInput, Math.abs(raw));
        this.low[c] += loCoeff * (raw - this.low[c]); this.highLP[c] += hiCoeff * (raw - this.highLP[c]);
        const low = this.low[c], mid = this.highLP[c] - low, high = raw - this.highLP[c];
        const selected = color ? raw : (s.low !== false ? low : 0) + (s.mid !== false ? mid : 0) + (s.high !== false ? high : 0);
        const excluded = raw - selected;
        let wet = 0, write = selected;
        if (color) {
          const cutoff = Math.min(sampleRate * .4, amount < 0 ? 20000 * Math.pow(30 / 20000, a) : 20 * Math.pow(12000 / 20, a));
          const coeff = 1 - Math.exp(-2 * Math.PI * cutoff / sampleRate);
          if (type === 'filter') {
            // Resonant two-integrator low/highpass, bounded damping.
            const g = Math.tan(Math.PI * cutoff / sampleRate), q = 1.8 - param * 1.35;
            const band = (this.f2[c] + g * (raw - this.f[c])) / (1 + g * (g + q));
            const lowpass = this.f[c] + g * band, hp = raw - q * band - lowpass;
            this.f2[c] = 2 * band - this.f2[c]; this.f[c] = 2 * lowpass - this.f[c];
            wet = amount < 0 ? lowpass : hp;
          } else if (type === 'crush') {
            const steps = Math.pow(2, 3 + (1 - param * a) * 12);
            const crushed = Math.round(this.hold[c] * steps) / steps;
            this.f[c] += coeff * (crushed - this.f[c]); wet = amount > 0 ? crushed - this.f[c] : crushed;
            wet = raw * (1 - a) + wet * a;
          } else if (type === 'sweep') {
            const center = 100 + param * param * 10000;
            const g = Math.tan(Math.PI * Math.min(sampleRate * .4, center) / sampleRate), q = amount < 0 ? .15 + 1.6 * a : 1.8 - 1.6 * a;
            const band = (this.f2[c] + g * (raw - this.f[c])) / (1 + g * (g + q));
            const lowpass = this.f[c] + g * band, hp = raw - q * band - lowpass;
            this.f2[c] = 2 * band - this.f2[c]; this.f[c] = 2 * lowpass - this.f[c];
            wet = raw * (1 - a) + (amount < 0 ? hp + lowpass : band * q) * a;
          } else if (type === 'noise') {
            const n = this.noise(); this.f[c] += coeff * (n - this.f[c]);
            wet = raw + (amount < 0 ? this.f[c] : n - this.f[c]) * a * param * .35;
          } else {
            const d = type === 'space' ? sampleRate * (.029 + c * .012) : sampleRate * (.19 + c * .047);
            const tap = this.read(c, d), tap2 = type === 'space' ? this.read(c, sampleRate * (.043 + c * .017)) : 0;
            this.f[c] += (amount < 0 ? .08 : .35) * (tap - this.f[c]);
            const filtered = amount < 0 ? this.f[c] : tap - this.f[c] * .7;
            wet = raw + (filtered + tap2 * .4) * a * .8; write = raw + filtered * feedback;
          }
          if (a < .0001 || !s.enabled) wet = raw;
        } else if (isTail) {
          if (type === 'reverb') {
            const size = s.timeMode === 'manual' ? Math.max(.01, Math.min(1, s.manualTime / 100)) : Math.max(.08, Math.min(1, seconds / 4));
            const tone = s.padHeld ? .03 + s.padPosition * .7 : .3;
            wet = (this.read(c, sampleRate * (.031 + size * .037 + c * .011)) + this.read(1 - c, sampleRate * (.047 + size * .051)) * .7 + this.read(c, sampleRate * (.073 + size * .071)) * .5) / 2.2;
            this.f[c] += tone * (wet - this.f[c]); wet = this.f[c]; write = (on ? selected : 0) + wet * (.35 + size * .57);
          } else {
            const moving = type === 'spiral' ? delay * (.95 + .1 * lfo) : delay;
            wet = this.read(type === 'pingPong' ? 1 - c : c, moving);
            write = (on ? selected : 0) + (type === 'delay' ? 0 : wet * feedback);
            if (type === 'pingPong' && c === 1) write = wet * feedback;
          }
          // Input mutes on disengage; stored tail drains naturally.
        } else if (type === 'roll' || type === 'tripletRoll' || type === 'helix') {
          wet = this.captureLength ? this.capture[c][this.capturePos] : selected;
          if (type === 'helix') wet = selected * .25 + wet * (.45 + .55 * (s.depth || 0));
          wet = excluded + wet; if (!on) wet = 0;
        } else if (type === 'flanger') {
          wet = excluded + selected * .65 + this.read(c, sampleRate * (.0007 + .006 * lfo)) * .65;
          write = selected + this.read(c, sampleRate * (.0007 + .006 * lfo)) * .45;
        } else if (type === 'phaser') {
          wet = selected; const coeff = -.88 + lfo * 1.65;
          for (let stage = 0; stage < 4; stage++) { const y = -coeff * wet + this.ap[c][stage]; this.ap[c][stage] = wet + coeff * y; wet = y; }
          wet = excluded + (wet + selected) * .5;
        } else if (type === 'filter' || type === 'tripletFilter') {
          const cutoff = 100 * Math.pow(140, lfo), coeff = 1 - Math.exp(-2 * Math.PI * cutoff / sampleRate);
          this.f[c] += coeff * (selected - this.f[c]); wet = excluded + this.f[c];
        } else if (type === 'trans') {
          const duty = .1 + (1 - (s.depth || 0)) * .7;
          const edge = Math.min(1, phase * period / 64, Math.max(0, (duty - phase) * period / 64));
          wet = excluded + selected * Math.max(0, edge);
        } else if (type === 'mobius') {
          let tone = 0;
          for (let octave = 0; octave < 5; octave++) {
            const pos = ((this.phase / seconds * (s.direction === -1 ? -1 : 1) + octave / 5) % 1 + 1) % 1;
            const hz = 45 * Math.pow(2, pos * 6), envelope = Math.sin(Math.PI * pos) ** 2;
            this.osc[c][octave] = (this.osc[c][octave] + hz / sampleRate) % 1;
            const ph = this.osc[c][octave];
            tone += (s.padHeld && s.padPosition > .6 ? 2 * ph - 1 : Math.sin(2 * Math.PI * ph)) * envelope;
          }
          tone *= .09; this.oscLow[c] += loCoeff * (tone - this.oscLow[c]); this.oscHigh[c] += hiCoeff * (tone - this.oscHigh[c]);
          wet = ((s.low !== false ? this.oscLow[c] : 0) + (s.mid !== false ? this.oscHigh[c] - this.oscLow[c] : 0) + (s.high !== false ? tone - this.oscHigh[c] : 0)) * this.fade;
        } else wet = raw;
        if (!color && !isTail && type !== 'mobius') wet *= this.fade;
        const safe = Number.isFinite(wet) ? wet : 0;
        out[c][i] = Math.max(-8, Math.min(8, safe));
        this.maxOutput = Math.max(this.maxOutput, Math.abs(out[c][i]));
        this.history[c][this.historyPos] = raw;
        this.ring[c][this.pos] = Number.isFinite(write) ? Math.max(-8, Math.min(8, write)) : 0;
      }
      this.pos = (this.pos + 1) % this.size; this.historyPos = (this.historyPos + 1) % this.size; this.recorded++;
      if (this.captureLength) this.capturePos = (this.capturePos + 1) % this.captureLength;
      this.phase += 1 / sampleRate; this.processedFrames++;
    }
    return true;
  }
}
registerProcessor('vault-a9-fx', VaultA9Fx);
