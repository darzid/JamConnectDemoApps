import {
  AudioDeviceLike,
  AudioGraphBase,
  AudioGraphParameters,
  AudioParameterDefinition
} from "../../ts/jamconnect-audiograph.ts";
import { TR909Snare } from "./devices/TR909Snare.ts";
import { TR909Rimshot } from "./devices/TR909Rimshot.ts";
import { TR909Ride } from "./devices/TR909Ride.ts";
import { TR909TomVoice } from "./devices/TR909Toms.ts";

export type DrumInstrumentName =
  | "BD"
  | "SD"
  | "CP"
  | "LT"
  | "MT"
  | "HT"
  | "CH"
  | "OH"
  | "RS"
  | "RC";

export interface DrumVoiceLike extends AudioDeviceLike {
  note?: string;
  padNote?: string;
  duration?: string;
  toDestination(): this;
  triggerAttack?(...args: unknown[]): void;
  triggerAttackRelease?(...args: unknown[]): void;
  triggerRelease?(time?: number | string): void;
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

interface DrumCommonParams {
  level: NumericParamDef;
  drive: NumericParamDef;
  reverb: NumericParamDef;
  decay: NumericParamDef;
  [key: string]: AudioParameterDefinition;
}

interface TunedDrumParams extends DrumCommonParams {
  tune: NumericParamDef;
}

interface BassDrumParams extends TunedDrumParams {
  pitchDecay: NumericParamDef;
}

export interface Jam909Parameters extends AudioGraphParameters {
  reverb: {
    preDelay: NumericParamDef;
    decay: NumericParamDef;
  };
  distortion: {
    distortion: NumericParamDef;
    oversample: OptionParamDef<"none" | "2x" | "4x">;
  };
  compressor: {
    threshold: NumericParamDef;
    ratio: NumericParamDef;
  };
  limiter: {
    threshold: NumericParamDef;
    makeup: NumericParamDef;
  };
  BD: BassDrumParams;
  SD: TunedDrumParams;
  CP: DrumCommonParams;
  LT: TunedDrumParams;
  MT: TunedDrumParams;
  HT: TunedDrumParams;
  CH: TunedDrumParams;
  OH: TunedDrumParams;
  RS: TunedDrumParams;
  RC: TunedDrumParams;
}

const parametersOld: Jam909Parameters = {
  BD: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.35,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.01,
        max: 0.5,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 6,
      deviceParameter: "detune.value",
      range: {
        min: -2400,
        max: 1200,
        displayValueUnit: "ct"
      }
    },
    pitchDecay: {
      value: 0.04,
      deviceParameter: "pitchDecay",
      range: {
        min: 0.01,
        max: 0.1
      }
    }
  },
  
  SD: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.35,
      deviceParameter: "bodySynth.envelope.decay",
      range: {
        min: 0.01,
        max: 0.5,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0,
      deviceParameter: "bodySynth.detune.value",
      range: {
        min: -2400,
        max: 1200,
        displayValueUnit: "ct"
      }
    }
  },
  
  CP: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.14,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.01,
        max: 0.5,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    }
  },
  
  LT: {
    level: {
      value: 0.6,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.7,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0.35,
      deviceParameter: "tune",
      range: {
        min: 0.1,
        max: 0.6
      }
    }
  },
  
  MT: {
    level: {
      value: 0.5,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.45,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0.5,
      deviceParameter: "tune",
      range: {
        min: 0.1,
        max: 0.6
      }
    }
  },
  
  HT: {
    level: {
      value: 0.55,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.3,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0.65,
      deviceParameter: "tune",
      range: {
        min: 0.1,
        max: 0.6
      }
    }
  },
  
  CH: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.05,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.020,
        max: 0.2,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0,
      deviceParameter: "detune.value",
      range: {
        min: -1200,
        max: 1200,
        displayValueUnit: "ct"
      }
    }
  },
  
  OH: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 2,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 5,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.3,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.050,
        max: 0.4,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0,
      deviceParameter: "detune.value",
      range: {
        min: -1200,
        max: 1200,
        displayValueUnit: "ct"
      }
    }
  },
  
  RS: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.008,
      deviceParameter: "decay",
      range: {
        min: 0.001,
        max: 0.03,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0,
      deviceParameter: "tune",
      range: {
        min: -600,
        max: 600,
        displayValueUnit: "ct"
      }
    }
  },
  
  RC: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 2.5,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 4,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 1,
      deviceParameter: "tune",
      range: {
        min: 0.5,
        max: 2
      }
    }
  },
  
  reverb: {
    preDelay: {
      value: 0,
      deviceParameter: "preDelay",
      range: {
        min: 0,
        max: 0.2,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    decay: {
      value: 0.25,
      deviceParameter: "decay",
      midiControlMapping: 91,
      range: {
        min: 0.001,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    }
  },
  
  distortion: {
    distortion: {
      value: 0,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    },
    oversample: {
      value: "none",
      deviceParameter: "oversample",
      options: ["none", "2x", "4x"],
      optionNames: ["none", "2x", "4x"]
    },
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

const parameters: Jam909Parameters = {
  BD: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 1,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.5,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.01,
        max: 0.5,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 186.24,
      deviceParameter: "detune.value",
      range: {
        min: -2400,
        max: 1200,
        displayValueUnit: "ct"
      }
    },
    pitchDecay: {
      value: 0.1,
      deviceParameter: "pitchDecay",
      range: {
        min: 0.01,
        max: 0.1
      }
    }
  },

  SD: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.8391,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.2596,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.01566,
      deviceParameter: "bodySynth.envelope.decay",
      range: {
        min: 0.01,
        max: 0.5,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: -648.96,
      deviceParameter: "bodySynth.detune.value",
      range: {
        min: -2400,
        max: 1200,
        displayValueUnit: "ct"
      }
    }
  },

  CP: {
    level: {
      value: 0,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.3628,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.16271,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.01,
        max: 0.5,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    }
  },

  LT: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 1,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.3214,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 1,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0.19,
      deviceParameter: "tune",
      range: {
        min: 0.1,
        max: 0.6
      }
    }
  },

  MT: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.5477,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.3293,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.64456,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0.25,
      deviceParameter: "tune",
      range: {
        min: 0.1,
        max: 0.6
      }
    }
  },

  HT: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.5652,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.2696,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.69792,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 0.44,
      deviceParameter: "tune",
      range: {
        min: 0.1,
        max: 0.6
      }
    }
  },

  CH: {
    level: {
      value: 0,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.4725,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.3976,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.03974,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.02,
        max: 0.2,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: -146.77,
      deviceParameter: "detune.value",
      range: {
        min: -1200,
        max: 1200,
        displayValueUnit: "ct"
      }
    }
  },

  OH: {
    level: {
      value: 0,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.5177,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 5,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.24967,
      deviceParameter: "envelope.decay",
      range: {
        min: 0.05,
        max: 0.4,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: -271.15,
      deviceParameter: "detune.value",
      range: {
        min: -1200,
        max: 1200,
        displayValueUnit: "ct"
      }
    }
  },

  RS: {
    level: {
      value: 1,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.6286,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.5,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 0.01856,
      deviceParameter: "decay",
      range: {
        min: 0.001,
        max: 0.03,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: -471.04,
      deviceParameter: "tune",
      range: {
        min: -600,
        max: 600,
        displayValueUnit: "ct"
      }
    }
  },

  RC: {
    level: {
      value: 0,
      deviceParameter: "level",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    drive: {
      value: 0.6757,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    reverb: {
      value: 0.9238,
      deviceParameter: "reverb",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100
      }
    },
    decay: {
      value: 4,
      deviceParameter: "decay",
      range: {
        min: 0.1,
        max: 4,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    tune: {
      value: 1.49,
      deviceParameter: "tune",
      range: {
        min: 0.5,
        max: 2
      }
    }
  },

  reverb: {
    preDelay: {
      value: 0.09273,
      deviceParameter: "preDelay",
      range: {
        min: 0,
        max: 0.2,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    decay: {
      value: 0.14202,
      deviceParameter: "decay",
      midiControlMapping: 91,
      range: {
        min: 0.001,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    }
  },

  distortion: {
    distortion: {
      value: 0.5518,
      deviceParameter: "distortion",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 100,
        displayValueUnit: "%"
      }
    },
    oversample: {
      value: "4x",
      deviceParameter: "oversample",
      options: ["none", "2x", "4x"],
      optionNames: ["none", "2x", "4x"]
    }
  },

  compressor: {
    threshold: {
      value: "-50.32",
      deviceParameter: "threshold.value",
      range: {
        min: -90,
        max: 0,
        displayValueUnit: "db"
      }
    },
    knee: {
      value: 23.39,
      deviceParameter: "knee.value",
      range: {
        min: 0,
        max: 40
      }
    },
    ratio: {
      value: 10.51,
      deviceParameter: "ratio.value",
      range: {
        min: 1,
        max: 20
      }
    },
    attack: {
      value: 0.02987,
      deviceParameter: "attack.value",
      range: {
        min: 0,
        max: 1,
        displayValueMultiplier: 1000,
        displayValueUnit: "ms"
      }
    },
    release: {
      value: 0.07396,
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
      value: "-20.19",
      deviceParameter: "threshold.value",
      range: {
        min: -30,
        max: 0,
        displayValueUnit: "db"
      }
    },
    makeup: {
      value: 1,
      deviceParameter: "makeup",
      range: {
        min: 1,
        max: 10
      }
    }
  }
};


export class Jam909AudioGraph extends AudioGraphBase {
  jam909Params: Jam909Parameters;
  sampleBuffers: Record<string, ToneAudioBufferLike | null>;
  liveMode: Record<string, boolean>;
  players: Record<string, TonePlayerNode>;

  constructor() {
    super(parameters, -1, -30, 3);
    this.jam909Params = parameters;

    const reverb = new Tone.Reverb({
      preDelay: this.jam909Params.reverb.preDelay.value,
      decay: this.jam909Params.reverb.decay.value
    }).connect(this.groupBus);
    this.devices.effects.reverb = reverb as unknown as AudioDeviceLike;

    const distortion = new Tone.Distortion({
      distortion: this.jam909Params.distortion.distortion.value,
      oversample: this.jam909Params.distortion.oversample.value,
      wet: 1
    }).connect(this.groupBus);
    this.devices.effects.distortion = distortion as unknown as AudioDeviceLike;

    const bd = this.createBD();
    this.devices.instruments.BD = bd as unknown as AudioDeviceLike;
    this.deviceGains.BD = AudioGraphBase.createDeviceGain(
      this.groupBus,
      this.devices.instruments.BD,
      this.jam909Params.BD.level.value,
      this.devices.effects.reverb,
      this.jam909Params.BD.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.BD,
      this.deviceGains.BD,
      this.devices.effects.distortion,
      this.jam909Params.BD.drive.value
    );

    const sd = this.createSD();
    this.devices.instruments.SD = sd as unknown as AudioDeviceLike;
    this.deviceGains.SD = AudioGraphBase.createDeviceGain(
      this.groupBus,
      this.devices.instruments.SD,
      this.jam909Params.SD.level.value,
      this.devices.effects.reverb,
      this.jam909Params.SD.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.SD,
      this.deviceGains.SD,
      this.devices.effects.distortion,
      this.jam909Params.SD.drive.value
    );

    const cp = this.createCP();
    this.devices.instruments.CP = cp as unknown as AudioDeviceLike;
    this.deviceGains.CP = AudioGraphBase.createDeviceGain(
      this.groupBus,
      this.devices.instruments.CP,
      this.jam909Params.CP.level.value,
      this.devices.effects.reverb,
      this.jam909Params.CP.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.CP,
      this.deviceGains.CP,
      this.devices.effects.distortion,
      this.jam909Params.CP.drive.value
    );

    const lt = this.createLT();
    this.devices.instruments.LT = lt as unknown as AudioDeviceLike;
    lt.connect(this.groupBus);
    this.deviceGains.LT = lt.output;
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.LT,
      this.deviceGains.LT,
      this.devices.effects.reverb,
      this.jam909Params.LT.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.LT,
      this.deviceGains.LT,
      this.devices.effects.distortion,
      this.jam909Params.LT.drive.value
    );

    const mt = this.createMT();
    this.devices.instruments.MT = mt as unknown as AudioDeviceLike;
    mt.connect(this.groupBus);
    this.deviceGains.MT = mt.output;
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.MT,
      this.deviceGains.MT,
      this.devices.effects.reverb,
      this.jam909Params.MT.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.MT,
      this.deviceGains.MT,
      this.devices.effects.distortion,
      this.jam909Params.MT.drive.value
    );

    const ht = this.createHT();
    this.devices.instruments.HT = ht as unknown as AudioDeviceLike;
    ht.connect(this.groupBus);
    this.deviceGains.HT = ht.output;
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.HT,
      this.deviceGains.HT,
      this.devices.effects.reverb,
      this.jam909Params.HT.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.HT,
      this.deviceGains.HT,
      this.devices.effects.distortion,
      this.jam909Params.HT.drive.value
    );

    const ch = this.createCH();
    this.devices.instruments.CH = ch as unknown as AudioDeviceLike;
    this.deviceGains.CH = AudioGraphBase.createDeviceGain(
      this.groupBus,
      this.devices.instruments.CH,
      this.jam909Params.CH.level.value,
      this.devices.effects.reverb,
      this.jam909Params.CH.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.CH,
      this.deviceGains.CH,
      this.devices.effects.distortion,
      this.jam909Params.CH.drive.value
    );

    const oh = this.createOH();
    this.devices.instruments.OH = oh as unknown as AudioDeviceLike;
    this.deviceGains.OH = AudioGraphBase.createDeviceGain(
      this.groupBus,
      this.devices.instruments.OH,
      this.jam909Params.OH.level.value,
      this.devices.effects.reverb,
      this.jam909Params.OH.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.OH,
      this.deviceGains.OH,
      this.devices.effects.distortion,
      this.jam909Params.OH.drive.value
    );

    const rs = this.createRS();
    this.devices.instruments.RS = rs as unknown as AudioDeviceLike;
    this.deviceGains.RS = AudioGraphBase.createDeviceGain(
      this.groupBus,
      this.devices.instruments.RS,
      this.jam909Params.RS.level.value,
      this.devices.effects.reverb,
      this.jam909Params.RS.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.RS,
      this.deviceGains.RS,
      this.devices.effects.distortion,
      this.jam909Params.RS.drive.value
    );

    const rc = this.createRC();
    this.devices.instruments.RC = rc as unknown as AudioDeviceLike;
    this.deviceGains.RC = AudioGraphBase.createDeviceGain(
      this.groupBus,
      this.devices.instruments.RC,
      this.jam909Params.RC.level.value,
      this.devices.effects.reverb,
      this.jam909Params.RC.reverb.value
    );
    AudioGraphBase.createDeviceSend(
      this.groupBus,
      this.devices.instruments.RC,
      this.deviceGains.RC,
      this.devices.effects.distortion,
      this.jam909Params.RC.drive.value
    );

    // Each drum keeps track of its pre-rendered buffer and state
    this.sampleBuffers = {
      BD: null,
      SD: null,
      CP: null,
      LT: null,
      MT: null,
      HT: null,
      CH: null,
      OH: null,
      RS: null,
      RC: null
    };

    this.liveMode = {
      BD: false,
      SD: false,
      CP: false,
      LT: false,
      MT: false,
      HT: false,
      CH: false,
      OH: false,
      RS: false,
      RC: false
    };

    this.players = {
      BD: new Tone.Player().connect(this.deviceGains.BD),
      SD: new Tone.Player().connect(this.deviceGains.SD),
      CP: new Tone.Player().connect(this.deviceGains.CP),
      LT: new Tone.Player().connect(this.deviceGains.LT),
      MT: new Tone.Player().connect(this.deviceGains.MT),
      HT: new Tone.Player().connect(this.deviceGains.HT),
      CH: new Tone.Player().connect(this.deviceGains.CH),
      OH: new Tone.Player().connect(this.deviceGains.OH),
      RS: new Tone.Player().connect(this.deviceGains.RS),
      RC: new Tone.Player().connect(this.deviceGains.RC)
    };

    console.log("Created players");
  }

  async renderDrumBuffer(
    instrumentName: string,
    _currentParams?: AudioGraphParameters
  ): Promise<ToneAudioBufferLike> {
    // Drum durations in seconds needed for the tail
    const durations: Record<string, number> = {
      BD: 0.8,
      SD: 0.6,
      CP: 0.5,
      LT: 1.0,
      MT: 0.8,
      HT: 0.6,
      CH: 0.3,
      OH: 1.5,
      RS: 0.5,
      RC: 4.0
    };
    const duration = durations[instrumentName] || 0.8;

    // Tone.Offline executes purely in memory at maximum CPU speed
    const buffer = await Tone.Offline(async () => {
      let voice: DrumVoiceLike | undefined;
      if (instrumentName === "BD") {
        voice = this.createBD().toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "SD") {
        voice = this.createSD().toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "CP") {
        voice = this.createCP().toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "LT") {
        voice = new TR909TomVoice("low", {
          tune: this.jam909Params.LT.tune.value,
          decay: this.jam909Params.LT.decay.value,
          level: 1
        }).toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "MT") {
        voice = new TR909TomVoice("mid", {
          tune: this.jam909Params.MT.tune.value,
          decay: this.jam909Params.MT.decay.value,
          level: 1
        }).toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "HT") {
        voice = new TR909TomVoice("hi", {
          tune: this.jam909Params.HT.tune.value,
          decay: this.jam909Params.HT.decay.value,
          level: 1
        }).toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "CH") {
        voice = this.createCH().toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "OH") {
        voice = this.createOH().toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "RS") {
        voice = this.createRS().toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 1.0);
      } else if (instrumentName === "RC") {
        voice = this.createRC().toDestination() as unknown as DrumVoiceLike;
        this.playDrum(voice, 0, 4.0);
      }
    }, duration);

    return buffer;
  }

  playDrum(instrument: DrumVoiceLike, time: number, velocity: number): void {
    if (instrument.duration) {
      if (instrument.note) {
        instrument.triggerAttackRelease?.(instrument.note, instrument.duration, time, velocity);
      } else {
        instrument.triggerAttackRelease?.(instrument.duration, time, velocity);
      }
    } else {
      if (instrument.note) {
        instrument.triggerAttack?.(instrument.note, time, velocity);
      } else {
        instrument.triggerAttack?.(time, velocity);
      }
    }
  }

  createBD(): ToneSynthLike {
    const BD = new Tone.MembraneSynth({
      pitchDecay: this.jam909Params.BD.pitchDecay.value,
      octaves: 6,
      detune: this.jam909Params.BD.tune.value,
      oscillator: { type: "sine" },
      envelope: {
        attack: 0.005,
        decay: this.jam909Params.BD.decay.value,
        sustain: 0,
        release: 0.2
      }
    });
    BD.note = "C1";
    BD.padNote = "C2";
    BD.duration = "";
    return BD;
  }

  createSD(): TR909Snare {
    const SD = new TR909Snare();
    SD.bodySynth.detune.value = this.jam909Params.SD.tune.value;
    SD.bodySynth.envelope.decay = this.jam909Params.SD.decay.value;
    SD.note = "C2";
    SD.padNote = "C#2";
    SD.duration = "16n";
    return SD;
  }

  createCP(): ToneNoiseSynthLike {
    const CP = new Tone.NoiseSynth({
      noise: { type: "pink" },
      envelope: {
        attack: 0.003,
        decay: this.jam909Params.CP.decay.value,
        sustain: 0,
        release: 0.2
      }
    });
    CP.note = "";
    CP.padNote = "D2";
    CP.duration = "16n";
    return CP;
  }

  createLT(): TR909TomVoice {
    const LT = new TR909TomVoice("low", {
      tune: this.jam909Params.LT.tune.value,
      decay: this.jam909Params.LT.decay.value,
      level: this.jam909Params.LT.level.value
    });
    LT.note = "";
    LT.padNote = "D#2";
    return LT;
  }

  createMT(): TR909TomVoice {
    const MT = new TR909TomVoice("mid", {
      tune: this.jam909Params.MT.tune.value,
      decay: this.jam909Params.MT.decay.value,
      level: this.jam909Params.MT.level.value
    });
    MT.note = "";
    MT.padNote = "E2";
    return MT;
  }

  createHT(): TR909TomVoice {
    const HT = new TR909TomVoice("hi", {
      tune: this.jam909Params.HT.tune.value,
      decay: this.jam909Params.HT.decay.value,
      level: this.jam909Params.HT.level.value
    });
    HT.note = "";
    HT.padNote = "F2";
    return HT;
  }

  createRS(): TR909Rimshot {
    const RS = new TR909Rimshot();
    RS.tune = this.jam909Params.RS.tune.value;
    RS.decay = this.jam909Params.RS.decay.value;
    RS.note = "";
    RS.padNote = "F#2";
    RS.duration = "";
    return RS;
  }

  createCH(): ToneSynthLike {
    const CH = new Tone.MetalSynth({
      detune: this.jam909Params.CH.tune.value,
      envelope: {
        attack: 0.001,
        decay: this.jam909Params.CH.decay.value,
        sustain: 0,
        release: 0.2
      },
      harmonicity: 0.65,
      modulationIndex: 1,
      octaves: 0.832
    });
    CH.note = "G3";
    CH.padNote = "G2";
    CH.duration = "";
    return CH;
  }

  createOH(): ToneSynthLike {
    const OH = new Tone.MetalSynth({
      detune: this.jam909Params.OH.tune.value,
      envelope: {
        attack: 0.001,
        decay: this.jam909Params.OH.decay.value,
        sustain: 0.0,
        release: 0.2
      },
      harmonicity: 0.65,
      modulationIndex: 1,
      octaves: 0.832
    });
    OH.note = "G3";
    OH.padNote = "G#2";
    OH.duration = "2n";
    return OH;
  }

  createRC(): TR909Ride {
    const RC = new TR909Ride();
    RC.tune = this.jam909Params.RC.tune.value;
    RC.decay = this.jam909Params.RC.decay.value;
    RC.note = "";
    RC.padNote = "A2";
    RC.duration = "";
    return RC;
  }
}
