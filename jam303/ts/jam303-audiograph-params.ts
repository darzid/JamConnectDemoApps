var lfoRateOptions = ["16t", "16n", "8t", "16n.", "8n", "4t", "8n.", "4n", "2t", "4n.", "2n", "2n.", "1m", "2m", "3m", "4m", "128m"];
var lfoRateOptionNames = [];

console.log("16m", Tone.Time("16m").toBarsBeatsSixteenths());
lfoRateOptions.forEach(option => {
	let optionName = "";
	if (option.endsWith("m"))
	  optionName = option.replace("m", "/1");
	else if (option.endsWith("t"))
	  optionName = "1/" + option;
	else 
	  optionName = "1/" + option.replace("n", "");
	lfoRateOptionNames.push(optionName);
//	console.log(`${option} => ${optionName} = ${Tone.Time(option).toBarsBeatsSixteenths()}`);
});

const lfoRates = {
  options: lfoRateOptions,
  optionNames: lfoRateOptionNames
}

var delayTimeOptions = ["16t", "32n.", "16n", "8t", "16n.", "8n", "4t", "8n.", "4n", "2t", "4n.", "2n", "2n.", "1m", "2m", "3m", "4m"];
var delayTimeOptionNames = [];

delayTimeOptions.forEach(option => {
	let optionName = "";
	if (option.endsWith("m"))
	  optionName = option.replace("m", "/1");
	else if (option.endsWith("t"))
	  optionName = "1/" + option;
	else 
	  optionName = "1/" + option.replace("n", "");
	delayTimeOptionNames.push(optionName);
});

//	console.log(`${op
export const parameters: Jam303Parameters = {

  tb303: {
    tune: {
      value: 0,
      deviceParameter: "oscillator.detune.value",
      midiControlMapping: 94,
      range: {
        min: -1200,
        max: 1200,
        step: 1,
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
      options: delayTimeOptions,
      optionNames: delayTimeOptionNames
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
