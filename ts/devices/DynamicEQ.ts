import * as Tone from "tone";

export type DynamicEQFilterType = "peaking" | "lowshelf" | "highshelf";

export interface DynamicEQBandOptions {
  id?: string;
  frequency?: number;
  type?: DynamicEQFilterType;
  Q?: number;
  defaultGain?: number;      // Resting gain in dB
  sidechainAmount?: number;  // Max boost (+dB) or duck (-dB)
  sidechainDrive?: number;   // Input sensitivity multiplier (default 1)
  smoothing?: number;        // Envelope follower smoothing in seconds
  bypass?: boolean;
}

/**
 * Single dynamic EQ band whose filter gain is modulated by an external
 * sidechain audio signal:
 *   sidechainInput -> Follower (0..1) -> Multiply (amount dB) -> Add (defaultGain dB) -> filter.gain
 */
export class DynamicEQBand {
  readonly id: string;
  readonly input: Tone.Filter;
  readonly output: Tone.Filter;
  readonly sidechainInput: Tone.Gain;

  private readonly follower: Tone.Follower;
  private readonly amount: Tone.Multiply;
  private readonly baseGain: Tone.Add;
  private readonly modMeter: Tone.Waveform;

  private _bypass = false;
  private _savedDefaultGain: number;
  private _savedSidechainAmount: number;

  constructor(options: DynamicEQBandOptions = {}) {
    const {
      id = crypto.randomUUID(),
      frequency = 1000,
      type = "peaking",
      Q = 1,
      defaultGain = 0,
      sidechainAmount = -12,
      sidechainDrive = 1,
      smoothing = 0.05,
      bypass = false,
    } = options;

    this.id = id;
    this._savedDefaultGain = defaultGain;
    this._savedSidechainAmount = sidechainAmount;

    // Main audio path
    this.input = new Tone.Filter({ frequency, type, Q, gain: defaultGain });
    this.output = this.input;

    // Sidechain control path
    this.sidechainInput = new Tone.Gain(sidechainDrive);
    this.follower = new Tone.Follower(smoothing);
    this.amount = new Tone.Multiply(sidechainAmount);
    this.baseGain = new Tone.Add(defaultGain);

    // Lightweight 16-sample buffer to read the live dB modulation offset for UIs
    this.modMeter = new Tone.Waveform(16);

    this.sidechainInput.chain(
      this.follower,
      this.amount,
      this.baseGain,
      this.input.gain
    );
    this.amount.connect(this.modMeter);

    if (bypass) {
      this.bypass = true;
    }
  }

  // --- Filter parameters ---

  get frequency(): number {
    return Number(this.input.frequency.value);
  }
  set frequency(hz: number) {
    this.input.frequency.value = hz;
  }

  get Q(): number {
    return Number(this.input.Q.value);
  }
  set Q(q: number) {
    this.input.Q.value = q;
  }

  get type(): DynamicEQFilterType {
    return this.input.type as DynamicEQFilterType;
  }
  set type(t: DynamicEQFilterType) {
    this.input.type = t;
  }

  // --- Dynamic / sidechain parameters ---

  get defaultGain(): number {
    return this._savedDefaultGain;
  }
  set defaultGain(db: number) {
    this._savedDefaultGain = db;
    if (!this._bypass) {
      this.baseGain.value = db;
    }
  }

  get sidechainAmount(): number {
    return this._savedSidechainAmount;
  }
  set sidechainAmount(db: number) {
    this._savedSidechainAmount = db;
    if (!this._bypass) {
      this.amount.value = db;
    }
  }

  get sidechainDrive(): number {
    return this.sidechainInput.gain.value;
  }
  set sidechainDrive(gain: number) {
    this.sidechainInput.gain.value = gain;
  }

  get smoothing(): number {
    return Number(this.follower.smoothing);
  }
  set smoothing(seconds: number) {
    this.follower.smoothing = seconds;
  }

  get bypass(): boolean {
    return this._bypass;
  }
  set bypass(value: boolean) {
    this._bypass = value;
    if (value) {
      this.baseGain.value = 0;
      this.amount.value = 0;
    } else {
      this.baseGain.value = this._savedDefaultGain;
      this.amount.value = this._savedSidechainAmount;
    }
  }

  // --- Sidechain routing helpers ---

  connectSidechain(source: Tone.ToneAudioNode): this {
    source.connect(this.sidechainInput);
    return this;
  }

  disconnectSidechain(source: Tone.ToneAudioNode): this {
    source.disconnect(this.sidechainInput);
    return this;
  }

  // --- Metering & visualization ---

  /** Current dynamic gain offset in dB (0 when idle). */
  getModulationDb(): number {
    if (this._bypass) return 0;
    const values = this.modMeter.getValue();
    return values[0] ?? 0;
  }

  /** Effective live filter gain in dB (defaultGain + current sidechain modulation). */
  getLiveGainDb(): number {
    if (this._bypass) return 0;
    return this._savedDefaultGain + this.getModulationDb();
  }

  /**
   * Returns the band's magnitude response in dB for the given frequency array.
   * Uses the Tone.Filter's underlying BiquadFilterNode.
   */
  getFrequencyResponseDbOld(frequencies: Float32Array): Float32Array {
    const out = new Float32Array(frequencies.length);
    if (this._bypass) return out;

    const mag = this.input.getFrequencyResponse(frequencies.length);
    // Tone.Filter.getFrequencyResponse uses a linear frequency grid;
    // for custom log-spaced frequencies, query the native BiquadFilterNode if needed.
    for (let i = 0; i < out.length; i++) {
      out[i] = 20 * Math.log10(Math.max(mag[i] ?? 1, 1e-6));
    }
    return out;
  }

    /**
   * Exact biquad magnitude response in dB for a custom (e.g. log-spaced) frequency grid.
   * Set `useLiveGain: true` to include real-time sidechain modulation.
   * Pass a reusable `out` buffer to avoid allocations in `requestAnimationFrame`.
   */
  getFrequencyResponseDb(
    frequencies: Float32Array,
    options: { useLiveGain?: boolean; out?: Float32Array } = {}
  ): Float32Array {
    const { useLiveGain = true, out = new Float32Array(frequencies.length) } = options;
    if (this._bypass) {
      out.fill(0);
      return out;
    }

    const gainDb = useLiveGain ? this.getLiveGainDb() : this._savedDefaultGain;
    const sampleRate = Tone.getContext().sampleRate;

    return computeBiquadResponseDb(
      this.type,
      this.frequency,
      this.Q,
      gainDb,
      sampleRate,
      frequencies,
      out
    );
  }

  dispose(): void {
    this.input.dispose();
    this.sidechainInput.dispose();
    this.follower.dispose();
    this.amount.dispose();
    this.baseGain.dispose();
    this.modMeter.dispose();
  }
}

/**
 * Multi-band Sidechain Dynamic EQ engine.
 * Chains bands in series between `input` and `output`.
 */
export class DynamicEQ {
  readonly input: Tone.Gain;
  readonly output: Tone.Gain;

  private bands: DynamicEQBand[] = [];

  constructor(initialBands: DynamicEQBandOptions[] = []) {
    this.input = new Tone.Gain(1);
    this.output = new Tone.Gain(1);

    for (const opts of initialBands) {
      this.bands.push(new DynamicEQBand(opts));
    }
    this.rewire();
  }

  addBand(options: DynamicEQBandOptions = {}): DynamicEQBand {
    const band = new DynamicEQBand(options);
    this.bands.push(band);
    this.rewire();
    return band;
  }

  removeBand(id: string): boolean {
    const index = this.bands.findIndex((b) => b.id === id);
    if (index === -1) return false;

    const [removed] = this.bands.splice(index, 1);
    this.rewire();
    removed.dispose();
    return true;
  }

  getBand(id: string): DynamicEQBand | undefined {
    return this.bands.find((b) => b.id === id);
  }

  getBands(): readonly DynamicEQBand[] {
    return this.bands;
  }

  clearBands(): void {
    const old = this.bands;
    this.bands = [];
    this.rewire();
    old.forEach((b) => b.dispose());
  }

  private scratchBuffer = new Float32Array(0);

  /**
   * Combined magnitude response in dB across all active bands.
   */
  getTotalFrequencyResponseDb(
    frequencies: Float32Array,
    options: { useLiveGain?: boolean; out?: Float32Array } = {}
  ): Float32Array {
    const { useLiveGain = true, out = new Float32Array(frequencies.length) } = options;
    out.fill(0);

    if (this.scratchBuffer.length !== frequencies.length) {
      this.scratchBuffer = new Float32Array(frequencies.length);
    }

    for (const band of this.bands) {
      if (band.bypass) continue;
      band.getFrequencyResponseDb(frequencies, {
        useLiveGain,
        out: this.scratchBuffer,
      });
      for (let i = 0; i < out.length; i++) {
        out[i] += this.scratchBuffer[i];
      }
    }

    return out;
  }

  /** Reconnects `input -> band[0] -> ... -> band[n-1] -> output`. */
  private rewire(): void {
    this.input.disconnect();
    for (const band of this.bands) {
      band.output.disconnect();
    }

    if (this.bands.length === 0) {
      this.input.connect(this.output);
      return;
    }

    this.input.connect(this.bands[0].input);
    for (let i = 0; i < this.bands.length - 1; i++) {
      this.bands[i].output.connect(this.bands[i + 1].input);
    }
    this.bands[this.bands.length - 1].output.connect(this.output);
  }

  /** Connect the EQ output to a destination node. */
  connect(destination: Tone.InputNode): this {
    this.output.connect(destination);
    return this;
  }

  toDestination(): this {
    this.output.toDestination();
    return this;
  }

  dispose(): void {
    this.clearBands();
    this.input.dispose();
    this.output.dispose();
  }
  


}

export class DynamicEQRenderer {
  constructor(eq: DynamicEQ, canvas: HTMLCanvasElement) {
    this.freqs = createLogFrequencyGrid(canvas.width, 20, 20000);
    this.staticCurve = new Float32Array(canvas.width);
    this.liveCurve = new Float32Array(canvas.width);
    this.eq = eq;
    this.canvas = canvas;
  }

  render() {
    // Resting EQ curve (e.g. subtle dashed line)
    this.eq.getTotalFrequencyResponseDb(this.freqs, { useLiveGain: false, out: this.staticCurve });
  
    // Live sidechain-modulated curve (e.g. bright solid line)
    this.eq.getTotalFrequencyResponseDb(this.freqs, { useLiveGain: true, out: this.liveCurve });
  
    // Draw liveCurve[x] directly at pixel column x...
    requestAnimationFrame(() => this.render());
  }
}

/** Generates a log-spaced frequency array for canvas X-axis rendering (e.g. 20 Hz – 20 kHz). */
export function createLogFrequencyGrid(
  numPoints: number,
  minHz = 20,
  maxHz = 20000
): Float32Array {
  const freqs = new Float32Array(numPoints);
  const logMin = Math.log10(minHz);
  const logMax = Math.log10(maxHz);
  const step = (logMax - logMin) / Math.max(1, numPoints - 1);

  for (let i = 0; i < numPoints; i++) {
    freqs[i] = Math.pow(10, logMin + i * step);
  }
  return freqs;
}

/**
 * Computes exact W3C Web Audio API biquad magnitude response in dB.
 * Note: Per the W3C spec, `lowshelf` and `highshelf` use fixed shelf slope S = 1 (ignoring Q).
 */
export function computeBiquadResponseDb(
  type: SidechainFilterType,
  f0: number,
  Q: number,
  gainDb: number,
  sampleRate: number,
  frequencies: Float32Array,
  out: Float32Array = new Float32Array(frequencies.length)
): Float32Array {
  if (Math.abs(gainDb) < 1e-4) {
    out.fill(0);
    return out;
  }

  const w0 = (2 * Math.PI * f0) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const A = Math.pow(10, gainDb / 40);

  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (type === "peaking") {
    const alpha = sinW0 / (2 * Math.max(Q, 1e-4));
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else if (type === "lowshelf") {
    const alpha = sinW0 / Math.SQRT2; // W3C spec: S = 1
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * ((A + 1) - (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = 2 * A * ((A - 1) - (A + 1) * cosW0);
    b2 = A * ((A + 1) - (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = (A + 1) + (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = -2 * ((A - 1) + (A + 1) * cosW0);
    a2 = (A + 1) + (A - 1) * cosW0 - twoSqrtAAlpha;
  } else if (type === "highshelf") {
    const alpha = sinW0 / Math.SQRT2; // W3C spec: S = 1
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * ((A + 1) + (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = -2 * A * ((A - 1) + (A + 1) * cosW0);
    b2 = A * ((A + 1) + (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = (A + 1) - (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = 2 * ((A - 1) - (A + 1) * cosW0);
    a2 = (A + 1) - (A - 1) * cosW0 - twoSqrtAAlpha;
  }

  const twoPiOverFs = (2 * Math.PI) / sampleRate;
  for (let i = 0; i < frequencies.length; i++) {
    const w = frequencies[i] * twoPiOverFs;
    const cosW = Math.cos(w);
    const sinW = Math.sin(w);
    const cos2W = 2 * cosW * cosW - 1;
    const sin2W = 2 * sinW * cosW;

    const numRe = b0 + b1 * cosW + b2 * cos2W;
    const numIm = -(b1 * sinW + b2 * sin2W);
    const denRe = a0 + a1 * cosW + a2 * cos2W;
    const denIm = -(a1 * sinW + a2 * sin2W);

    const magSq = (numRe * numRe + numIm * numIm) / (denRe * denRe + denIm * denIm);
    out[i] = 10 * Math.log10(Math.max(magSq, 1e-12));
  }

  return out;
}
