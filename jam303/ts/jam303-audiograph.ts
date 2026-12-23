import {
  AudioGraphBase,
  AudioDeviceLike,
  AudioGraphParameters,
  AudioParameterDefinition
} from "../../ts/jamconnect-audiograph.ts";

import {
  parameters
} from "./jam303-audiograph-params.ts";

export class Jam303AudioGraph extends AudioGraphBase {
  declare params: Jam303Parameters;

  readonly tb303: TB303SynthLike;
  readonly delay: TonePingPongDelayLike;
  readonly distortion: ToneDistortionLike;
  readonly filter: ToneFilterLike;
  readonly cutoffLfo: ToneLFOLike;
  readonly resonanceLfo: ToneLFOLike;

  constructor() {
    super(parameters);
    
    // Ping Pong Delay Unit
    this.delay = new Tone.PingPongDelay({
      delayTime: this.params.delay.rate.value,
      feedback: this.params.delay.feedback.value,
      wet: this.params.delay.amount.value
    });
    this.devices.effects.delay = this.delay;

    // Saturation / Distortion Unit
    this.distortion = new Tone.Distortion({
      oversample: this.params.distortion.oversample.value,
      distortion: this.params.distortion.drive.value,
      wet: this.params.distortion.dryWet.value
    });
    this.devices.effects.distortion = this.distortion;

    // TB303
    this.tb303 = new Tone.MonoSynth({
      oscillator: {
        type: this.params.tb303.waveform.value
      },
      envelope: {
        attack: 0.003,
        decay: this.params.tb303.decay.value,
        sustain: 0,
        release: 0.05
      },
      filter: {
        Q: this.params.tb303.resonance.value,
        type: "lowpass",
        rolloff: -24
      },
      filterEnvelope: {
        attack: 0.003,
        decay: this.params.tb303.decay.value,
        sustain: 0.0,
        release: 0.1,
        baseFrequency: this.params.tb303.cutoff.value,
        octaves: this.params.tb303.envMod.value * 5,
        exponent: 2
      }
    });
    this.devices.instruments.tb303 = this.tb303;

    this.tb303._accent = this.params.tb303.accent.value;

    Object.defineProperty(this.tb303, "decay", {
      get: () => this.tb303.envelope.decay,
      set: (val: number) => {
        this.tb303.envelope.decay = val;
        this.tb303.filterEnvelope.decay = val;
      }
    });

    Object.defineProperty(this.tb303, "envMod", {
      get: () => this.tb303._envMod,
      set: (val: number) => {
        this.tb303._envMod = val;
        this.tb303.filterEnvelope.octaves = val * 5;
      }
    });
    this.tb303._envMod = this.params.tb303.envMod.value;

    Object.defineProperty(this.tb303, "accent", {
      get: () => this.tb303._accent,
      set: (val: number) => {
        this.tb303._accent = val;
      }
    });

    Object.defineProperty(this.tb303, "drive", {
      get: () => this.distortion.distortion,
      set: (val: number) => {
        this.distortion.distortion = val;
      }
    });

    // Modulated Filter + LFOs
    this.devices.modules.filter = new Tone.Filter();

    // Cutoff LFO
    this.devices.modules.cutoffLfo = new Tone.LFO(
      this.params.cutoffLfo.rate.value,
      this.params.tb303.cutoff.range.min,
      this.params.tb303.cutoff.range.max
    );
    
    Object.defineProperty(this.devices.modules.cutoffLfo, "amount", {
      get: () => this.devices.modules.cutoffLfo.amplitude.value,
      set: (val: number) => {
        this.devices.modules.cutoffLfo.amplitude.value = val;
      }
    });  
    
    this.devices.modules.cutoffLfo.amount = 0;
    this.devices.modules.cutoffLfo.phase = this.params.cutoffLfo.phase.value;
    this.devices.modules.cutoffLfo.connect(this.devices.modules.filter.frequency);
  
    // Resonance LFO
    this.devices.modules.resonanceLfo = new Tone.LFO(
      this.params.resonanceLfo.rate.value,
      this.params.tb303.resonance.range.min,
      this.params.tb303.resonance.range.max
    );
    
    Object.defineProperty(this.devices.modules.resonanceLfo, "amount", {
      get: () => this.devices.modules.resonanceLfo.amplitude.value,
      set: (val: number) => {
        if (this.devices.modules.resonanceLfo.amplitude.value == 0 && val > 0)
          this.devices.modules.resonanceLfo.connect(this.devices.instruments.tb303.filter.Q);
        else if (this.devices.modules.resonanceLfo.amplitude.value > 0 && val == 0)
          this.devices.modules.resonanceLfo.disconnect(this.devices.instruments.tb303.filter.Q);
        this.devices.modules.resonanceLfo.amplitude.value = val;
      }
    });
    
    this.devices.modules.resonanceLfo.amount = 0;
    this.devices.modules.resonanceLfo.phase = this.params.resonanceLfo.phase.value;
  
    // Chain 303 Audio Routing
    this.devices.instruments.tb303.chain(this.devices.modules.filter, this.distortion, this.delay, this.groupBus);
  }

  start(): boolean {
    if (!super.start()) return false;
  
  //  this.devices.modules.cutoffLfo.phase = this.params.cutoffLfo.phase.value;
  //  this.devices.modules.cutoffLfo.amount = this.devices.modules.cutoffLfo.amount;
    //this.tb303.filterEnvelope.baseFrequency = this.params.tb303.cutoff.value;
  
    this.devices.modules.cutoffLfo.sync();
    this.devices.modules.cutoffLfo.start(0);
    
    //this.devices.modules.resonanceLfo.phase = this.params.resonanceLfo.phase.value;
   // this.devices.modules.resonanceLfo.amount = this.devices.modules.resonanceLfo.amount;
    //this.devices.instruments.tb303.filter.Q.value = this.params.tb303.resonance.value,
    
    this.devices.modules.resonanceLfo.sync();
    this.devices.modules.resonanceLfo.start(0);

    return true;
  }

  stop(): boolean {
    if (!super.stop()) return false;
    
    this.devices.modules.cutoffLfo.stop();
    this.devices.modules.cutoffLfo.unsync();
    
    this.devices.modules.resonanceLfo.stop();
    this.devices.modules.resonanceLfo.unsync();
    
    return true;
  }
  
  play303StepNote(
    noteFreq: string | number,
    accent: boolean,
    slide: boolean,
    duration: string | number,
    time: number
  ): void {
    try {
      if (accent) {
        this.tb303.volume.setValueAtTime(-4, time);
        this.tb303.filterEnvelope.octaves =
          this.params.tb303.envMod.value * 7.5 * this.params.tb303.accent.value;
        this.tb303.envelope.decay = this.params.tb303.decay.value * 0.7;
      } else {
        this.tb303.volume.setValueAtTime(-8, time);
        this.tb303.filterEnvelope.octaves = this.params.tb303.envMod.value * 4.5;
        this.tb303.envelope.decay = this.params.tb303.decay.value;
      }

      this.tb303.portamento = slide ? 0.08 : 0;
      this.tb303.triggerAttackRelease(noteFreq, duration, time);
    } catch (err) {
      const stack = err instanceof Error ? err.stack : undefined;
      console.error("error", err, stack);
    }
  }

  start303Note(
    noteFreq: string | number,
    accent: boolean,
    time: number,
    slide = false
  ): void {
    try {
      if (accent) {
        this.tb303.volume.setValueAtTime(4, time);
        this.tb303.filterEnvelope.octaves =
          this.params.tb303.envMod.value * 7.5 * this.params.tb303.accent.value;
        this.tb303.envelope.decay = this.params.tb303.decay.value * 0.7;
      } else {
        this.tb303.volume.setValueAtTime(0, time);
        this.tb303.filterEnvelope.octaves = this.params.tb303.envMod.value * 4.5;
        this.tb303.envelope.decay = this.params.tb303.decay.value;
      }

      this.tb303.portamento = slide ? 0.08 : 0;
      this.tb303.triggerAttack(noteFreq, time);
    } catch (err) {
      const stack = err instanceof Error ? err.stack : undefined;
      console.error("error", err, stack);
    }
  }

  stop303Note(time: number): void {
    try {
      this.tb303.triggerRelease(time);
    } catch (err) {
      const stack = err instanceof Error ? err.stack : undefined;
      console.error("error", err, stack);
    }
  }
}
