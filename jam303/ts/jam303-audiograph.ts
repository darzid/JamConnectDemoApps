import {
  AudioGraphBase,
  AudioDeviceLike,
  AudioGraphParameters,
  AudioParameterDefinition
} from "../../ts/jamconnect-audiograph.ts";

interface ToneParamLike {
  value: number | string;
  setValueAtTime?(value: number, time: number): void;
}

interface ToneEnvelopeLike {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

interface ToneFilterEnvelopeLike extends ToneEnvelopeLike {
  baseFrequency: number;
  octaves: number;
  exponent: number;
}

interface ToneChainableNode extends AudioDeviceLike {
  chain(...nodes: unknown[]): this;
}

export interface TonePingPongDelayLike extends AudioDeviceLike {
  delayTime: ToneParamLike;
  feedback: ToneParamLike;
  wet: ToneParamLike;
}

export interface ToneDistortionLike extends AudioDeviceLike {
  oversample: "none" | "2x" | "4x";
  distortion: number;
  wet: ToneParamLike;
}

export interface ToneFilterLike extends AudioDeviceLike {
  frequency: ToneParamLike;
  Q: ToneParamLike;
}

export interface ToneLFOLike extends AudioDeviceLike {
  phase: number;
  frequency: ToneParamLike;
  amplitude: ToneParamLike;
  start(time?: number | string): this;
  stop(time?: number | string): this;
}

export interface TB303SynthLike extends ToneChainableNode {
  oscillator: { type: string; detune: ToneParamLike };
  envelope: ToneEnvelopeLike;
  filter: ToneFilterLike;
  filterEnvelope: ToneFilterEnvelopeLike;
  volume: { value: number; setValueAtTime(value: number, time: number): void };
  portamento: number;
  _accent: number;
  _envMod: number;
  decay: number;
  envMod: number;
  accent: number;
  drive: number;
  triggerAttackRelease(
    note: string | number,
    duration: string | number,
    time?: number,
    velocity?: number
  ): void;
  triggerAttack(note: string | number, time?: number, velocity?: number): void;
  triggerRelease(time?: number): void;
}

declare global {
  interface ToneGlobal {
    PingPongDelay: new (options?: {
      delayTime?: string | number;
      feedback?: number;
      wet?: number;
    }) => TonePingPongDelayLike;
    Distortion: new (options?: {
      oversample?: "none" | "2x" | "4x";
      distortion?: number;
      wet?: number;
    }) => ToneDistortionLike;
    MonoSynth: new (options?: Record<string, unknown>) => TB303SynthLike;
    Filter: new (options?: Record<string, unknown>) => ToneFilterLike;
    LFO: new (
      frequency?: string | number,
      min?: number,
      max?: number
    ) => ToneLFOLike;
  }
}

interface NumericParamDef extends AudioParameterDefinition {
  value: number;
  range: {
    min: number;
    max: number;
    displayValueMultiplier?: number;
    displayValueUnit?: string;
  };
}

interface OptionParamDef<T extends string = string> extends AudioParameterDefinition {
  value: T;
  options: T[];
  optionNames: string[];
}

export interface Jam303Parameters extends AudioGraphParameters {
  
  tb303: {
    tune: NumericParamDef;
    cutoff: NumericParamDef;
    resonance: NumericParamDef;
    envMod: NumericParamDef;
    decay: NumericParamDef;
    accent: NumericParamDef;
    waveform: OptionParamDef<"sawtooth" | "square">;
  };
  cutoffLfo: {
    amount: NumericParamDef;
    phase: NumericParamDef;
    rate: OptionParamDef;
  };
  resonanceLfo: {
    amount: NumericParamDef;
    phase: NumericParamDef;
    rate: OptionParamDef;
  };
  delay: {
    rate: OptionParamDef;
    feedback: NumericParamDef;
    amount: NumericParamDef;
  };
  distortion: {
    oversample: OptionParamDef<"none" | "2x" | "4x">;
    drive: NumericParamDef;
    dryWet: NumericParamDef;
  };
}

const lfoRates = {
	options: ["16t", "16n", "16n.", "8t", "8n", "8n.", "4t", "4n", "4n.", "2t", "2n", "2n.", "1m", "2m", "3m", "4m"],
	optionNames: ["1/16t", "1/16", "1/16.", "1/8t", "1/8", "1/8.", "1/4t", "1/4", "1/4.", "1/2t", "1/2", "1/2.", "1/1", "2/1", "3/1", "4/1"]
}

const parameters: Jam303Parameters = {

  tb303: {
    tune: {
      value: 0,
      deviceParameter: "oscillator.detune.value",
      midiControlMapping: 94,
      range: {
        min: -1200,
        max: 1200,
        displayValueUnit: "ct"
      }
    },
    cutoff: {
      value: 400,
      deviceParameter: "filterEnvelope.baseFrequency",
      midiControlMapping: 74,
      range: {
        min: 100,
        max: 8000,
        displayValueUnit: "Hz"
      }
    },
    resonance: {
      value: 7,
      deviceParameter: "filter.Q.value",
      midiControlMapping: 71,
      range: {
        min: 1,
        max: 20
      }
    },
    envMod: {
      value: 0,
      deviceParameter: "envMod",
      midiControlMapping: 1,
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    },
    decay: {
      value: 0.3,
      deviceParameter: "decay",
      midiControlMapping: 80,
      range: {
        min: 0.1,
        max: 1.2,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    accent: {
      value: 0.8,
      deviceParameter: "accent",
      midiControlMapping: 11,
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    },
    waveform: {
      value: "sawtooth",
      deviceParameter: "oscillator.type",
      midiControlMapping: 83,
      options: ["sawtooth", "square"],
      optionNames: ["sawtooth", "square"]
    }
  },

  cutoffLfo: {
    amount: {
      value: 0,
      deviceParameter: "amount",
      range: {
        min: 0,
        max: 1
      }
    },
    phase: {
      value: 0,
      deviceParameter: "phase",
      range: {
        min: 0,
        max: 360,
        displayValueUnit: "deg"
      }
    },
    rate: {
      value: "0:1:0",
      deviceParameter: "frequency.value",
      options: lfoRates.options,
      optionNames: lfoRates.optionNames
    }
  },

  resonanceLfo: {
    amount: {
      value: 0,
      deviceParameter: "amount",
      range: {
        min: 0,
        max: 1
      }
    },
    phase: {
      value: 0,
      deviceParameter: "phase",
      range: {
        min: 0,
        max: 360,
        displayValueUnit: "deg"
      }
    },
    rate: {
      value: "0:1:0",
      deviceParameter: "frequency.value",
      options: lfoRates.options,
      optionNames: lfoRates.optionNames
    }
  },
  
  delay: {
    rate: {
      value: "8n.",
      deviceParameter: "delayTime.value",
      options: ["16n.", "16n", "8n.", "8n", "4n.", "4n", "2n", "1n"],
      optionNames: ["1/16.", "1/16", "1/8.", "1/8", "1/4.", "1/4", "1/2", "1/1"]
    },
    feedback: {
      value: 0.3,
      deviceParameter: "feedback.value",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    },
    amount: {
      value: 0.25,
      deviceParameter: "wet.value",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    }
  },

  distortion: {
    oversample: {
      value: "none",
      deviceParameter: "oversample",
      options: ["none", "2x", "4x"],
      optionNames: ["none", "2x", "4x"]
    },
    drive: {
      value: 0.35,
      deviceParameter: "distortion",
      midiControlMapping: 77,
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    },
    dryWet: {
      value: 0.6,
      deviceParameter: "wet.value",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    }
  },
  
  compressor: {
    threshold: {
      value: "0",
      deviceParameter: "threshold.value",
      range: {
        min: -90,
        max: 0,
        displayValueUnit: "db"
      }
    },
    knee: {
      value: 0,
      deviceParameter: "knee.value",
      range: {
        min: 0,
        max: 40
      }
    },
    ratio: {
      value: 1,
      deviceParameter: "ratio.value",
      range: {
        min: 1,
        max: 20
      }
    },
    attack: {
      value: 1,
      deviceParameter: "attack.value",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    release: {
      value: 1,
      deviceParameter: "attack.value",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    }
  },
  
  limiter: {
    threshold: {
      value: "-1",
      deviceParameter: "threshold.value",
      range: {
        min: -30,
        max: 0,
        displayValueUnit: "db"
      }
    },
    makeup: {
      value: 2,
      deviceParameter: "makeup",
      range: {
        min: 1,
        max: 10
      }
    }
  },
};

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
    this.filter = new Tone.Filter();
    this.devices.modules.filter = this.filter;

    // Cutoff LFO
    this.cutoffLfo = new Tone.LFO(
      this.params.cutoffLfo.rate.value,
      this.params.tb303.cutoff.range.min,
      this.params.tb303.cutoff.range.max
    );
    this.cutoffLfo.amplitude.value = 0;
    this.cutoffLfo.phase = this.params.cutoffLfo.phase.value;
    this.cutoffLfo.connect(this.filter.frequency);
    this.cutoffLfo.start();
    this.devices.modules.cutoffLfo = this.cutoffLfo;
    Object.defineProperty(this.cutoffLfo, "amount", {
      get: () => this.cutoffLfo.amplitude.value,
      set: (val: number) => {
        this.cutoffLfo.amplitude.value = val;
      }
    });
    
    // Resonance LFO
    this.resonanceLfo = new Tone.LFO(
      this.params.resonanceLfo.rate.value,
      this.params.tb303.resonance.range.min,
      this.params.tb303.resonance.range.max
    );
    this.resonanceLfo.amplitude.value = 0;
    this.resonanceLfo.phase = this.params.resonanceLfo.phase.value;
    this.resonanceLfo.start();
    this.devices.modules.resonanceLfo = this.resonanceLfo;

    Object.defineProperty(this.resonanceLfo, "amount", {
      get: () => this.resonanceLfo.amplitude.value,
      set: (val: number) => {
        if (this.resonanceLfo.amplitude.value == 0 && val > 0)
          this.resonanceLfo.connect(this.tb303.filter.Q);
        else if (this.resonanceLfo.amplitude.value > 0 && val == 0)
          this.resonanceLfo.disconnect(this.tb303.filter.Q);
        this.resonanceLfo.amplitude.value = val;
      }
    });
    // Chain 303 Audio Routing
    this.tb303.chain(this.filter, this.distortion, this.delay, this.groupBus);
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
