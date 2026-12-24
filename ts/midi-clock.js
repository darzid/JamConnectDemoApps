const MIDI_CLOCK = 0xF8;    // Timing Clock (24 PPQN)
const MIDI_START = 0xFA;    // Start from beat 0
const MIDI_CONTINUE = 0xFB; // Resume from current position
const MIDI_STOP = 0xFC;     // Stop / Pause
const MIDI_SPP = 0xF2;      // Song Position Pointer (16th-note steps)

export class ToneMidiClock {
  /**
   * @param {object} [options]
   * @param {number} [options.ppqn=24] Pulses per quarter note (standard MIDI = 24)
   * @param {boolean} [options.sendSPP=true] Send Song Position Pointer on resume
   */
  constructor(audioGraph, { ppqn = 24, sendSPP = true } = {}) {
    this.ppqn = ppqn;
    this.sendSPP = sendSPP;

    /** @type {MIDIAccess | null} */
    this.midiAccess = null;
    /** @type {Map<string, { output: MIDIOutput, offsetMs: number, enabled: boolean }>} */
    this.targets = new Map();

    this._repeatId = null;
    this._attached = false;

    this._onStart = this._handleStart.bind(this);
    this._onPause = this._handleStop.bind(this);
    this._onStop = this._handleStop.bind(this);
  }

  /**
   * Request Web MIDI access and return available MIDIOutput devices.
   * Must be called in a secure context (HTTPS / localhost).
   */
  async init() {
    if (!navigator.requestMIDIAccess) {
      throw new Error("Web MIDI API is not supported in this browser.");
    }
    this.midiAccess = await navigator.requestMIDIAccess({ sysex: false });

    // Auto-remove disconnected outputs
    this.midiAccess.onstatechange = ({ port }) => {
      if (port.type === "output" && port.state === "disconnected") {
        this.targets.delete(port.id);
      }
    };

    return this.getAvailableOutputs();
  }

  /** @returns {MIDIOutput[]} */
  getAvailableOutputs() {
    if (!this.midiAccess) return [];
    return Array.from(this.midiAccess.outputs.values());
  }

  /**
   * Add or update a MIDI output target.
   * @param {MIDIOutput} output
   * @param {number} [offsetMs=0] Negative = send earlier (e.g. -18 for BLE MIDI)
   */
  addOutput(output, offsetMs = 0) {
    this.targets.set(output.id, { output, offsetMs, enabled: true });
  }

  /** Remove a MIDI output target by its MIDIOutput.id */
  removeOutput(outputId) {
    this.targets.delete(outputId);
  }

  /** Live-adjust latency compensation for a single device (in ms) */
  setOffset(outputId, offsetMs) {
    const target = this.targets.get(outputId);
    if (target) target.offsetMs = offsetMs;
  }

  /** Mute/unmute clock output for a single device without removing it */
  setEnabled(outputId, enabled) {
    const target = this.targets.get(outputId);
    if (target) target.enabled = enabled;
  }

  /**
   * Attach the MIDI clock to Tone.getTransport().
   * Call once after Tone.start() or before starting playback.
   */
  attach() {
    if (this._attached) return;

    const transport = Tone.getTransport();
    if (transport.PPQ % this.ppqn !== 0) {
      throw new Error(
        `Tone Transport PPQ (${transport.PPQ}) must be divisible by ${this.ppqn}.`
      );
    }

    // Default PPQ = 192 -> 192 / 24 = 8 ticks ("8i") per MIDI clock pulse.
    // Works accurately in any time signature and across live BPM changes.
    const ticksPerPulse = `${transport.PPQ / this.ppqn}i`;

    this._repeatId = transport.scheduleRepeat((time) => {
      this._broadcast([MIDI_CLOCK], time);
    }, ticksPerPulse, 0);

    transport.on("start", () => {
      this._onStart();
      console.log("start");
    });
    transport.on("pause", this._onPause);
    transport.on("stop", this._onStop);

    this._attached = true;
    console.log("Midiclock attached")
  }

  /** Detach all listeners and stop scheduling clock pulses */
  detach() {
    if (!this._attached) return;

    const transport = Tone.getTransport();
    if (this._repeatId !== null) {
      transport.clear(this._repeatId);
      this._repeatId = null;
    }

    transport.off("start", this._onStart);
    transport.off("pause", this._onPause);
    transport.off("stop", this._onStop);

    this._attached = false;
  }

  /**
   * Convert Tone AudioContext time (seconds) to Web MIDI DOMHighResTimeStamp (ms).
   */
  _audioTimeToMidiMs(audioTime, offsetMs = 0) {
    const rawCtx = Tone.getContext().rawContext;
    const ts = rawCtx.getOutputTimestamp?.();

    if (ts && ts.contextTime > 0 && ts.performanceTime > 0) {
      return ts.performanceTime + (audioTime - ts.contextTime) * 1000 + offsetMs;
    }
    return (
      performance.now() +
      (audioTime - Tone.getContext().currentTime) * 1000 +
      offsetMs
    );
  }

  _broadcast(bytes, audioTime, extraShiftMs = 0) {
    try {
      for (const { output, offsetMs, enabled } of this.targets.values()) {
        if (!enabled || output.state !== "connected") continue;
        const timestamp = this._audioTimeToMidiMs(audioTime, offsetMs + extraShiftMs);
        output.send(bytes, timestamp);
      }
    }
    catch (err) {
      console.error(err);
      throw err;
    }
  }

  _handleStart(time) {
    console.log("handleStart()")
    const transport = Tone.getTransport();
    const isFromBeginning = transport.ticks === 0;

    if (isFromBeginning) {
      // Shift Start 0.1ms earlier so hardware always receives 0xFA before pulse 0
      this._broadcast([MIDI_START], time, -0.1);
      return;
    }

    if (this.sendSPP) {
      // 1 SPP step = 1 sixteenth note = 6 MIDI clocks = PPQ / 4 ticks
      const sppSteps = Math.min(
        16383,
        Math.floor(transport.ticks / (transport.PPQ / 4))
      );
      const lsb = sppSteps & 0x7f;
      const msb = (sppSteps >> 7) & 0x7f;
      this._broadcast([MIDI_SPP, lsb, msb], time, -0.2);
    }

    this._broadcast([MIDI_CONTINUE], time, -0.1);
    console.log("handle started")
  }

  _handleStop(time) {
    this._broadcast([MIDI_STOP], time);
  }
}
