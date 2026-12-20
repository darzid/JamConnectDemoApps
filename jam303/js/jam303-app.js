import { Jam303AudioGraph } from "./jam303-audiograph.js";
import { Jam303Sequencer } from "./jam303-sequencer.js";
import { JamConnectApp } from "../../js/jamconnect-app.js";

export class Jam303App extends JamConnectApp {
  constructor() {
    super("jam303", new Jam303AudioGraph(), {
      visualizerStrokeColor: "#62DF7D",
      visualizerBackgroundColor: "#151B24"
    });
    super.registerServiceWorker("/jam303/jam303-service-worker.js", "/jam303/");
    this.sequencer = new Jam303Sequencer(this.jcClient, this.audioGraph, this.themeColorName);
    
    this.jcClient.connector.onMidiNoteOn = (appName, channel, note, velocity, time) => this.onReceiveMidiNoteOn(appName, channel, note, velocity, time);
    this.jcClient.connector.onMidiControlChange = (appName, channel, controlNumber, controlName, value, time) => this.onReceiveMidiControlChange(appName, channel, controlNumber, controlName, value, time);
  }
  
  createParameterKnob(parameterId, parameterControlMapping) {
    //console.log("jam303App.createParameterKnob")
    let parts = parameterId.split(".");
    let deviceName = parts[0];
    let parameterName = parts[1];
    let deviceKnobs = document.getElementById(deviceName + "-knobs");
    deviceKnobs.innerHTML += this.createKnobHtml(deviceName, parameterName);
  }
  
  createKnobHtml(deviceName, parameterName) {
    const indicatorColor = parameterName === "accent" ? "bg-oled-amber" : "bg-oled-blue";
    return `
      <div class="flex flex-col items-center gap-gutter-xs">
        <span class="font-label text-label-sm uppercase tracking-wider text-light-on-surface">${parameterName.toUpperCase()}</span>
        <div class="w-16 h-16 rounded-full metal-knob-bezel p-1 flex items-center justify-center">
          <div id="${deviceName}.${parameterName}" data-value="0.4" class="knob-dial w-full h-full rounded-full bg-oled-surface border border-oled-outline relative">
            <span class="absolute top-1.5 left-1/2 -translate-x-1/2 w-1 h-3.5 rounded-full ${indicatorColor}"></span>
          </div>
        </div>
        <span class="font-mono text-mono-sm tabular-nums text-light-on-surface" data-parameter="${deviceName}.${parameterName}">--</span>
      </div>`;
  }
  
  createParameterSwitch(parameterId, parameterControlMapping) {
    //console.log("jam909App.createParameterKnob")
    let parts = parameterId.split(".");
    let deviceName = parts[0];
    let parameterName = parts[1];
    let deviceKnobs = document.getElementById(deviceName + "-switches");
    
    deviceKnobs.innerHTML += this.createSwitchHtml(deviceName, parameterName, parameterControlMapping.options, parameterControlMapping.optionNames);
  }
  
  createSwitchHtml(deviceName, parameterName, options, optionNames) {
    let buttonsHtml = "";
    options.forEach((option, index) => {
      const activeClass = index === 0 ? "active-led " : "";
      const label = optionNames[index] ?? option;
      buttonsHtml += `<button data-parameter="${deviceName}.${parameterName}" data-value="${option}" class="${activeClass}studio-switch-btn tactile-key px-2 py-1 rounded-xs border border-metal-silver-border font-mono text-mono-sm uppercase text-light-on-surface">${label}</button>`;
    });

    return `
      <div class="device-switch flex flex-wrap items-center justify-between gap-gutter-sm">
        <span class="font-label text-label-sm uppercase tracking-wider text-light-on-surface">${parameterName.toUpperCase()}</span>
        <div id="${deviceName}.${parameterName}" class="inline-flex flex-wrap rounded-sm bg-metal-silver-dark border border-metal-silver-border p-gutter-xs gap-gutter-xs">${buttonsHtml}</div>
      </div>`;
  }

  jamConnectNotePlayed(appName, instrument, note, velocity, duration, time) {
  	if (Tone.Transport.state == 'started' && !this.sequencer.isSequenceEmpty)
  		return;
  	this.playNote("tb303", note, { accent: velocity == 1 }, duration, time);
  }
  
  onReceiveMidiNoteOn(appName, channel, note, velocity, time) {
    if (appName != "jamMIDI") return;
    
  	console.log("onReceiveMidiNoteOn " + note, appName, channel, velocity);
  	this.audioGraph.play303StepNote(note, velocity > 120, false, "16n", Tone.now());
  }
  
  onReceiveMidiControlChange(appName, channel, controlNumber, controlName, value, time) {
    if (appName != "jamMIDI") return;
    
  	console.log("onReceiveMidiControlChange " + controlName + " -> " + value, appName, channel, controlNumber);
  	let parameterId = this.audioGraph.getMidiControlParameter(controlNumber);
  	if (parameterId) {
  	  this.jcClient.isApplyingRemoteUpdate = true;
      try {
    	  const normalizedValue = value / 127;
        const rangedValue = this.audioGraph.convertNormalizedValue(parameterId, normalizedValue);
        this.applyDeviceParameterChange(appName, parameterId, rangedValue);
      }
      finally {
        this.jcClient.isApplyingRemoteUpdate = false;
      }
  	}
  }
  
  playNote(instrumentName, note, stepData, duration, time) {
    this.audioGraph.play303StepNote(note, stepData.accent, stepData.slide, duration, time);
  }
  
  run() {
    super.run();
    
    // Initialize Lucide Icons
    lucide.createIcons();
    
    // Receive single-step or full-pattern updates from peers
    this.jcClient.connector.onPatternUpdated = (appName, instrumentName, newPattern, stepIndex, stepData, presetName) => {
      this.jcClient.isApplyingRemoteUpdate = true;
      try {
        if (Array.isArray(newPattern) && newPattern.length === 16) {
          this.sequencer.instrumentPatterns[instrumentName] = JSON.parse(JSON.stringify(newPattern));
          if (this.sequencer.selectedInstrumentName == instrumentName) {
            if (presetName && this.sequencer.patternSelect) this.sequencer.patternSelect.value = presetName;
            this.sequencer.refresh();
          }
        } else if (typeof stepIndex === 'number' && stepData) {
          if (this.sequencer.selectedInstrumentName == instrumentName) {
            this.sequencer.refreshStep(stepIndex, stepData);
          }
        }
      } finally {
        this.jcClient.isApplyingRemoteUpdate = false;
      }
    };
  }
}

const app = new Jam303App();
app.run();