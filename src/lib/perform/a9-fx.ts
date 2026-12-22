/** Musical algorithmic equivalents inspired by DJ mixer effect categories, not proprietary DSP. */
export type ColorFxType = 'space' | 'dubEcho' | 'crush' | 'sweep' | 'noise' | 'filter';
export type BeatFxType = 'delay' | 'echo' | 'pingPong' | 'spiral' | 'helix' | 'reverb' | 'flanger' | 'phaser' | 'filter' | 'tripletFilter' | 'trans' | 'roll' | 'tripletRoll' | 'mobius';
export type FxTarget = 0 | 1 | 2 | 3 | 'A' | 'B' | 'master';
export type A9FxState = {
  color: { type: ColorFxType; enabled: boolean; parameter: number; amounts: [number, number, number, number]; centerLock: boolean };
  beat: { type: BeatFxType; target: FxTarget; enabled: boolean; depth: number; beats: number; timeMode: 'beat' | 'manual'; manualTime: number; bpmMode: 'auto' | 'tap'; tapBpm: number; quantize: boolean; low: boolean; mid: boolean; high: boolean; padHeld: boolean; padPosition: number; direction: 1 | -1 };
};
const straight = [1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4, 8, 16];
const triplet = [1 / 12, 1 / 6, 1 / 3, 2 / 3, 4 / 3, 8 / 3, 4];
export const COLOR_FX: ReadonlyArray<{ id: ColorFxType; label: string; parameter: string }> = [
  { id: 'space', label: 'Space', parameter: 'Feedback' }, { id: 'dubEcho', label: 'Dub Echo', parameter: 'Feedback' },
  { id: 'crush', label: 'Crush', parameter: 'Resolution' }, { id: 'sweep', label: 'Sweep', parameter: 'Frequency' },
  { id: 'noise', label: 'Noise', parameter: 'Noise level' }, { id: 'filter', label: 'Filter', parameter: 'Resonance' },
];
export const BEAT_FX: ReadonlyArray<{ id: BeatFxType; label: string; beats: readonly number[]; min: number; max: number; unit: 'ms' | '%'; parameter: string }> = [
  ...(['delay', 'echo', 'pingPong', 'spiral', 'helix'] as const).map(id => ({ id, label: ({ delay: 'Delay', echo: 'Echo', pingPong: 'Ping Pong', spiral: 'Spiral', helix: 'Helix' })[id], beats: straight, min: 1, max: 4000, unit: 'ms' as const, parameter: 'Time' })),
  { id: 'reverb', label: 'Reverb', beats: straight, min: 1, max: 100, unit: '%', parameter: 'Size' },
  ...(['flanger', 'phaser', 'filter', 'tripletFilter', 'trans', 'roll', 'tripletRoll', 'mobius'] as const).map(id => ({ id, label: ({ flanger: 'Flanger', phaser: 'Phaser', filter: 'Filter', tripletFilter: 'Triplet Filter', trans: 'Trans', roll: 'Roll', tripletRoll: 'Triplet Roll', mobius: 'Mobius' })[id], beats: id.startsWith('triplet') ? triplet : ['flanger', 'phaser', 'filter', 'mobius'].includes(id) ? [...straight, 32, 64] : straight, min: 10, max: id.includes('oll') ? 4000 : id === 'trans' ? 16000 : 32000, unit: 'ms' as const, parameter: id === 'mobius' ? 'Cycle' : 'Time' })),
];
const finite = (value: number, fallback: number) => Number.isFinite(value) ? value : fallback;
const clamp = (value: number, lo: number, hi: number, fallback = lo) => Math.max(lo, Math.min(hi, finite(value, fallback)));
export function createDefaultA9FxState(): A9FxState {
  return { color: { type: 'filter', enabled: true, parameter: .35, amounts: [0, 0, 0, 0], centerLock: true }, beat: { type: 'echo', target: 'master', enabled: false, depth: .3, beats: .5, timeMode: 'beat', manualTime: 250, bpmMode: 'auto', tapBpm: 120, quantize: true, low: true, mid: true, high: true, padHeld: false, padPosition: .5, direction: 1 } };
}
export function normalizeA9FxState(state: A9FxState): A9FxState {
  const d = createDefaultA9FxState(), c = state.color, b = state.beat;
  const type = BEAT_FX.some(x => x.id === b.type) ? b.type : d.beat.type;
  const meta = BEAT_FX.find(x => x.id === type)!;
  return { color: { ...c, type: COLOR_FX.some(x => x.id === c.type) ? c.type : 'filter', enabled: !!c.enabled, centerLock: !!c.centerLock, parameter: clamp(c.parameter, 0, 1, .35), amounts: [0, 1, 2, 3].map(i => { const a = clamp(c.amounts[i], -1, 1, 0); return c.centerLock && Math.abs(a) < .025 ? 0 : a; }) as A9FxState['color']['amounts'] }, beat: { ...b, type, target: [0, 1, 2, 3, 'A', 'B', 'master'].includes(b.target) ? b.target : 'master', enabled: !!b.enabled, depth: clamp(b.depth, 0, 1, .3), beats: clamp(b.beats, 1 / 16, 64, .5), manualTime: clamp(b.manualTime, meta.min, meta.max, 250), tapBpm: clamp(b.tapBpm, 30, 300, 120), padPosition: clamp(b.padPosition, 0, 1, .5), direction: b.direction === -1 ? -1 : 1 } };
}
export type A9FxDiagnostic = { mode: 'color' | 'beat'; state: Record<string, unknown>; processedFrames: number; maxInput: number; maxOutput: number };
export class A9FxRack {
  readonly colorInputs: GainNode[];
  readonly colorOutputs: GainNode[];
  readonly beatInputs: GainNode[];
  readonly beatDryOutputs: GainNode[];
  readonly beatOutput: GainNode;
  ready = false;
  error: string | null = null;
  private colorDry: GainNode[];
  private colorWet: GainNode[];
  private sends: GainNode[];
  private colors: AudioWorkletNode[] = [];
  private beatNode: AudioWorkletNode | null = null;
  private state = createDefaultA9FxState();
  private clock = { bpm: 120, beat: 0 };
  private assignments: Array<'A' | 'B' | 'thru'> = ['A', 'B', 'A', 'B'];
  private loading: Promise<void> | null = null;
  private disposed = false;
  private barrierId = 0;
  private context:AudioContext;
  constructor(context: AudioContext) {
    this.context=context;
    const gains = () => Array.from({ length: 4 }, () => context.createGain());
    this.colorInputs = gains(); this.colorOutputs = gains(); this.colorDry = gains(); this.colorWet = gains();
    this.beatInputs = gains(); this.beatDryOutputs = gains(); this.sends = gains(); this.beatOutput = context.createGain();
    for (let i = 0; i < 4; i++) {
      this.colorInputs[i].connect(this.colorDry[i]).connect(this.colorOutputs[i]);
      this.colorWet[i].gain.value = 0; this.colorWet[i].connect(this.colorOutputs[i]);
      this.beatInputs[i].connect(this.beatDryOutputs[i]);
      this.beatInputs[i].connect(this.sends[i]); this.sends[i].gain.value = 0;
    }
  }
  initialize(): Promise<void> {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      try {
        await this.context.audioWorklet.addModule('/audio/a9-fx-processor.js');
        if (this.disposed) return;
        for (let i = 0; i < 4; i++) {
          const node = new AudioWorkletNode(this.context, 'vault-a9-fx', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { mode: 'color' } });
          this.colorInputs[i].connect(node).connect(this.colorWet[i]); this.colors.push(node);
        }
        this.beatNode = new AudioWorkletNode(this.context, 'vault-a9-fx', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { mode: 'beat' } });
        for (const send of this.sends) send.connect(this.beatNode);
        this.beatNode.connect(this.beatOutput); this.ready = true; this.update(this.state, this.clock, this.assignments);
      } catch (error) { this.error = error instanceof Error ? error.message : String(error); this.ready = false; }
    })();
    return this.loading;
  }
  update(state: A9FxState, clock: { bpm: number; beat: number }, assignments: Array<'A' | 'B' | 'thru'> = this.assignments): void {
    this.state = normalizeA9FxState(state); this.clock = clock; this.assignments = assignments;
    const { color, beat } = this.state, now = this.context.currentTime;
    const smooth = (gain: GainNode, value: number) => gain.gain.setTargetAtTime(value, now, .008);
    for (let i = 0; i < 4; i++) {
      const active = this.ready && color.enabled && Math.abs(color.amounts[i]) > .0001;
      smooth(this.colorDry[i], active ? 0 : 1); smooth(this.colorWet[i], active ? 1 : 0);
      this.colors[i]?.port.postMessage({ type: 'state', state: { ...color, amount: color.amounts[i] }, bpm: clock.bpm, beat: clock.beat });
      const selected = beat.target === 'master' || beat.target === i || assignments[i] === beat.target;
      const on = this.ready && (beat.enabled || beat.padHeld) && selected;
      const depth = on ? beat.depth : 0;
      // Delay/reverb families are additive; transformations replace the selected band only.
      const additive = ['delay', 'echo', 'pingPong', 'spiral', 'reverb', 'mobius'].includes(beat.type);
      smooth(this.beatDryOutputs[i], additive ? 1 : 1 - depth);
      // Keep the selected history live so Roll captures the preceding phrase.
      smooth(this.sends[i], this.ready && selected ? 1 : 0);
    }
    smooth(this.beatOutput, this.ready ? beat.depth : 0);
    this.beatNode?.port.postMessage({ type: 'state', state: beat, bpm: beat.bpmMode === 'tap' ? beat.tapBpm : clamp(clock.bpm, 30, 300, 120), beat: finite(clock.beat, 0) });
  }
  /** Optional control-message barrier for offline QA; never needed in the realtime render loop. */
  async flush(timeoutMs = 2000): Promise<A9FxDiagnostic[]> {
    if (!this.ready || this.disposed) throw new Error('FX rack is not ready');
    const nodes = [...this.colors, ...(this.beatNode ? [this.beatNode] : [])];
    const id = ++this.barrierId;
    return Promise.all(nodes.map(node => new Promise<A9FxDiagnostic>((resolve, reject) => {
      const done = () => { clearTimeout(timer); node.port.removeEventListener('message', receive); };
      const receive = (event: MessageEvent) => {
        if (event.data?.type !== 'ack' || event.data.id !== id) return;
        done(); resolve(event.data.diagnostic as A9FxDiagnostic);
      };
      const timer = setTimeout(() => { done(); reject(new Error(`FX state barrier ${id} timed out after ${timeoutMs}ms`)); }, Math.max(50, timeoutMs));
      node.port.addEventListener('message', receive); node.port.start();
      node.port.postMessage({ type: 'barrier', id });
    })));
  }
  reset(): void { for (const node of [...this.colors, ...(this.beatNode ? [this.beatNode] : [])]) node.port.postMessage({ type: 'reset' }); }
  dispose(): void {
    this.disposed = true; this.ready = false;
    for (const node of [...this.colors, ...(this.beatNode ? [this.beatNode] : [])]) { node.port.postMessage({ type: 'dispose' }); node.disconnect(); }
    for (const node of [...this.colorInputs, ...this.colorOutputs, ...this.colorDry, ...this.colorWet, ...this.beatInputs, ...this.beatDryOutputs, ...this.sends, this.beatOutput]) node.disconnect();
  }
}
