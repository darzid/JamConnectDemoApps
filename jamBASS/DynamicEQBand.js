export const MIN_FREQ = 20;
export const MAX_FREQ = 20000;
export const MIN_DB = -24;
export const MAX_DB = 24;

export class DynamicEQBand {
      constructor(options = {}) {
        this.id = options.id || crypto.randomUUID();
        this.number = options.number || 1;
        this.color = options.color || BAND_COLORS[0];

        this._frequency = options.frequency ?? 1000;
        this._type = options.type ?? 'peaking';
        this._Q = options.Q ?? 1.5;
        this._defaultGain = options.defaultGain ?? 0;
        this._sidechainAmount = options.sidechainAmount ?? -12;
        this._sidechainDrive = options.sidechainDrive ?? 1.0;
        this._smoothing = options.smoothing ?? 0.04;
        this._source = options.source ?? 'none';
        this._bypass = options.bypass ?? false;

        // Live modulation state (updated every animation frame)
        this.currentEnvelope = 0;
        this.currentModDb = 0;
        this.currentGain = this._defaultGain;

        // Audio nodes (created lazily once AudioContext is initialized)
        this.nodesInitialized = false;
        this.input = null;
        this.output = null;
        this.sidechainInput = null;
        this.follower = null;
        this.amount = null;
        this.baseGain = null;
        this.meterTap = null;
      }

      initAudio() {
        if (this.nodesInitialized) return;

        // 1. Main audio path: Tone.Filter
        this.input = new Tone.Filter({
          frequency: this._frequency,
          type: this._type,
          Q: this._Q,
          gain: this._bypass ? 0 : this._defaultGain,
        });
        this.output = this.input;

        // 2. Sidechain control path
        this.sidechainInput = new Tone.Gain(this._sidechainDrive);
        this.follower = new Tone.Follower(this._smoothing);
        this.amount = new Tone.Multiply(this._bypass ? 0 : this._sidechainAmount);
        this.baseGain = new Tone.Add(this._bypass ? 0 : this._defaultGain);

        // 3. Wire sidechain control signal -> filter.gain
        this.sidechainInput.chain(
          this.follower,
          this.amount,
          this.baseGain,
          this.input.gain
        );

        // 4. Tap follower output with Waveform(32) for 60fps UI envelope reading
        this.meterTap = new Tone.Waveform(32);
        this.follower.connect(this.meterTap);

        this.nodesInitialized = true;
      }

      /** Read live envelope (0..1) from the follower tap and compute real-time gain */
      updateLiveMetrics() {
        if (!this.nodesInitialized || !this.meterTap) {
          this.currentEnvelope = 0;
          this.currentModDb = 0;
          this.currentGain = this._bypass ? 0 : this._defaultGain;
          return;
        }
        const values = this.meterTap.getValue();
        let sum = 0;
        for (let i = 0; i < values.length; i++) {
          sum += Math.abs(values[i]);
        }
        const env = Math.min(1.5, sum / values.length);
        this.currentEnvelope = env;
        if (this._bypass) {
          this.currentModDb = 0;
          this.currentGain = 0;
        } else {
          this.currentModDb = env * this._sidechainAmount;
          this.currentGain = this._defaultGain + this.currentModDb;
        }
      }

      // --- Parameter Getters & Setters ---
      get frequency() { return this._frequency; }
      set frequency(val) {
        this._frequency = Math.max(MIN_FREQ, Math.min(MAX_FREQ, val));
        if (this.nodesInitialized) this.input.frequency.value = this._frequency;
      }

      get type() { return this._type; }
      set type(val) {
        this._type = val;
        if (this.nodesInitialized) this.input.type = val;
      }

      get Q() { return this._Q; }
      set Q(val) {
        this._Q = Math.max(0.2, Math.min(12, val));
        if (this.nodesInitialized) this.input.Q.value = this._Q;
      }

      get defaultGain() { return this._defaultGain; }
      set defaultGain(db) {
        this._defaultGain = Math.max(-18, Math.min(18, db));
        if (this.nodesInitialized && !this._bypass) {
          this.baseGain.value = this._defaultGain;
        }
      }

      get sidechainAmount() { return this._sidechainAmount; }
      set sidechainAmount(db) {
        this._sidechainAmount = Math.max(-24, Math.min(24, db));
        if (this.nodesInitialized && !this._bypass) {
          this.amount.value = this._sidechainAmount;
        }
      }

      get sidechainDrive() { return this._sidechainDrive; }
      set sidechainDrive(val) {
        this._sidechainDrive = Math.max(0.2, Math.min(4.0, val));
        if (this.nodesInitialized) {
          this.sidechainInput.gain.value = this._sidechainDrive;
        }
      }

      get smoothing() { return this._smoothing; }
      set smoothing(sec) {
        this._smoothing = Math.max(0.005, Math.min(0.4, sec));
        if (this.nodesInitialized) {
          this.follower.smoothing = this._smoothing;
        }
      }

      get source() { return this._source; }
      set source(src) {
        this._source = src;
      }

      get bypass() { return this._bypass; }
      set bypass(flag) {
        this._bypass = Boolean(flag);
        if (this.nodesInitialized) {
          this.baseGain.value = this._bypass ? 0 : this._defaultGain;
          this.amount.value = this._bypass ? 0 : this._sidechainAmount;
        }
      }

      dispose() {
        if (!this.nodesInitialized) return;
        try {
          this.input.dispose();
          this.sidechainInput.dispose();
          this.follower.dispose();
          this.amount.dispose();
          this.baseGain.dispose();
          this.meterTap.dispose();
        } catch (e) {
          console.warn('Dispose error:', e);
        }
        this.nodesInitialized = false;
      }
    }
