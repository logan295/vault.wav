import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const rate = 48000;
let Processor;
const context = vm.createContext({ sampleRate: rate, Float32Array, Float64Array, Math, Number, AudioWorkletProcessor: class { constructor() { this.replies = []; this.port = { onmessage: null, postMessage: value => this.replies.push(value) }; } }, registerProcessor: (_name, klass) => { Processor = klass; } });
vm.runInContext(fs.readFileSync(new URL('../public/audio/a9-fx-processor.js', import.meta.url), 'utf8'), context);
const make = (type, extra = {}, mode = 'beat') => {
 const p = new Processor({ processorOptions: { mode } });
 p.port.onmessage({ data: { type: 'state', state: { type, enabled: true, low: true, mid: true, high: true, beats: .25, depth: .7, timeMode: 'manual', manualTime: 100, amount: -.7, parameter: .5, ...extra }, bpm: 120, beat: 0 } });
 return p;
};
function render(p, frames, signal = () => 0) {
 const output = [new Float32Array(frames), new Float32Array(frames)];
 for (let offset = 0; offset < frames; offset += 128) {
  const n = Math.min(128, frames - offset), input = [new Float32Array(n), new Float32Array(n)], out = [new Float32Array(n), new Float32Array(n)];
  for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) input[c][i] = signal(offset + i, c);
  p.process([input], [out]);
  output[0].set(out[0], offset); output[1].set(out[1], offset);
 }
 for (const c of output) for (const v of c) assert.ok(Number.isFinite(v) && Math.abs(v) <= 8, 'bounded finite output');
 return output;
}
const energy = x => x.reduce((sum, value) => sum + value * value, 0);
const impulse = i => i === 0 ? .5 : 0;
const delay = render(make('delay'), 15000, impulse)[0];
assert.ok(Math.abs(delay[4800] - .5) < 1e-5, 'Delay tap exactly 100 ms');
assert.ok(Math.abs(delay[9600]) < 1e-6, 'Delay has no feedback');
const echo = render(make('echo'), 16000, impulse)[0];
assert.ok(echo[4800] > echo[9600] && echo[9600] > echo[14400] && echo[14400] > 0, 'Echo decays');
const ping = render(make('pingPong'), 15000, (i,c) => i === 0 && c === 0 ? .5 : 0);
assert.ok(ping[1][4800] > .4 && ping[0][9600] > .1, 'Ping Pong alternates channels');
const sine = i => Math.sin(i * Math.PI * 2 * 997 / rate) * .3;
for (const type of ['space','dubEcho','crush','sweep','noise','filter']) {
 const neutral = render(make(type, { amount: 0 }, 'color'), 4096, sine)[0];
 for(let i=0;i<neutral.length;i++) assert.equal(neutral[i], Math.fround(sine(i)), `${type} center is neutral`);
 const wet = render(make(type, {}, 'color'), 48000, sine)[0];
 assert.ok(energy(wet) > 0, `${type} emits audio`);
 assert.ok(wet.some((v,i) => Math.abs(v - Math.fround(sine(i))) > .0001), `${type} changes audio`);
}
for (const type of ['flanger','phaser','filter','tripletFilter','trans','reverb','spiral','mobius']) {
 const out = render(make(type), 48000, sine)[0]; assert.ok(energy(out) > 0, `${type} produces processed audio`);
}
for (const type of ['roll','tripletRoll','helix']) {
 const p = make(type, { enabled: false }); render(p, 12000, sine);
 p.port.onmessage({ data: { type: 'state', state: { ...p.s, enabled: true }, bpm: 120, beat: 0 } });
 const out = render(p, 9600)[0];
 assert.ok(energy(out) > 1, `${type} captures preceding real input`);
 if (type !== 'helix') for (let i = 1600; i < 4800; i++) assert.ok(Math.abs(out[i] - out[i+4800]) < .0001, `${type} repeats capture`);
 p.port.onmessage({ data: { type: 'reset' } }); assert.equal(energy(render(p, 10000)[0]), 0, `${type} reset removes captured phrase`);
}
const excluded = render(make('phaser', { low: false, mid: false, high: false }), 4096, sine)[0];
for(let i=0;i<excluded.length;i++) assert.equal(excluded[i], Math.fround(sine(i)), 'Excluded bands unchanged');
const tail = make('echo'); render(tail, 6000, impulse); tail.port.onmessage({ data: { type:'state', state: {...tail.s,enabled:false},bpm:120 } });
assert.ok(energy(render(tail,10000)[0]) > .01, 'Echo tail survives disengage');
const mobius = make('mobius', {enabled:false}); assert.ok(energy(render(mobius,48000)[0].slice(8000)) < 1e-10, 'Mobius off becomes silent');
console.log('A9 FX DSP: delay timing, decay, stereo routing, six neutral Color FX, fourteen algorithms, capture/repeat/reset, bands, tails, bounded output passed.');
// Exercise the actual TypeScript routing module without requiring a particular Node TS loader.
const { createRequire } = await import('node:module');
const require = createRequire(import.meta.url), ts = require('typescript');
const source = fs.readFileSync(new URL('../src/lib/perform/a9-fx.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
const nodes = [];
class Gain {
 constructor() { this.gain = { value: 1, setTargetAtTime(v) { this.value = v; } }; this.links = []; nodes.push(this); }
 connect(n) { this.links.push(n); return n; }
 disconnect() { this.links = []; }
}
class Worklet extends Gain {
 constructor(_context, _name, options) { super(); this.mode = options.processorOptions.mode; this.messages = []; this.listeners = new Set(); this.port = { postMessage: m => { this.messages.push(m); if(m.type === 'barrier') queueMicrotask(() => { for(const listener of this.listeners) listener({data:{type:'ack',id:m.id,diagnostic:{mode:this.mode,state:this.messages.filter(v=>v.type==='state').at(-1)?.state,processedFrames:0,maxInput:0,maxOutput:0}}}); }); }, addEventListener: (_type, fn) => this.listeners.add(fn), removeEventListener: (_type, fn) => this.listeners.delete(fn), start() {} }; }
}
const exports = {}, sandbox = { exports, AudioWorkletNode: Worklet, Array, Number, Math, String, setTimeout, clearTimeout };
vm.runInNewContext(compiled, sandbox);
const audio = { currentTime: 0, createGain: () => new Gain(), audioWorklet: { addModule: async url => assert.equal(url, '/audio/a9-fx-processor.js') } };
const rack = new exports.A9FxRack(audio), state = exports.createDefaultA9FxState();
assert.ok(rack.beatDryOutputs.every(n => n.gain.value === 1), 'Uninitialized rack remains dry unity');
await rack.initialize(); assert.equal(rack.ready, true);
state.beat = { ...state.beat, type: 'roll', target: 'A', enabled: true, depth: .6 };
state.color.amounts[0] = -.5;
rack.update(state, { bpm: 140, beat: 16 }, ['A', 'B', 'A', 'thru']);
assert.deepEqual(rack.beatDryOutputs.map(n => n.gain.value), [.4, 1, .4, 1], 'Assignment A selects channels 1/3 only');
const beat = nodes.find(n => n.mode === 'beat');
assert.equal(beat.messages.at(-1).bpm, 140); assert.equal(beat.messages.at(-1).state.type, 'roll');
const color = nodes.find(n => n.mode === 'color'); assert.equal(color.messages.at(-1).state.amount, -.5);
const path = new Set(); function visit(n) { assert.ok(!path.has(n), 'No feedback cycle in rack graph'); path.add(n); for (const next of n.links) visit(next); path.delete(n); }
for (const n of rack.beatInputs) visit(n);
state.beat.enabled = false; rack.update(state, { bpm: 140, beat: 20 });
assert.ok(rack.beatDryOutputs.every(n => n.gain.value === 1), 'Off restores native dry routing');
const acknowledgements = await rack.flush(); assert.equal(acknowledgements.length,5); assert.equal(acknowledgements.find(a=>a.mode==='beat').state.type,'roll'); assert.ok(nodes.filter(n=>n.listeners).every(n=>n.listeners.size===0), 'Barrier listeners cleaned');
rack.reset(); assert.equal(beat.messages.at(-1).type, 'reset');
rack.dispose(); assert.equal(rack.ready, false); assert.ok(nodes.every(n => n.links.length === 0), 'Dispose releases connections');
const invalid = exports.createDefaultA9FxState(); invalid.color.amounts = [NaN, Infinity, -5, 5]; invalid.beat.depth = NaN;
const clean = exports.normalizeA9FxState(invalid); assert.ok(clean.color.amounts.every(Number.isFinite)); assert.ok(Number.isFinite(clean.beat.depth));
console.log('A9 FX rack: async readiness, real parameter messages, assignment routing, unity bypass, acyclic graph, reset/disposal, finite state passed.');

const diagnosticProcessor = make('echo'); render(diagnosticProcessor,10000,impulse); diagnosticProcessor.port.onmessage({data:{type:'barrier',id:9}}); const reply=diagnosticProcessor.replies.at(-1); assert.equal(reply.id,9); assert.equal(reply.diagnostic.state.type,'echo'); assert.equal(reply.diagnostic.processedFrames,10000); assert.equal(reply.diagnostic.maxInput,.5); assert.ok(reply.diagnostic.maxOutput>.4); console.log('A9 FX control barrier: ordered worker state acknowledgements and audio counters passed.');
