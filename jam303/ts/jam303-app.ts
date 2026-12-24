import { Jam303AudioGraph } from "./jam303-audiograph.ts";
import { Jam303Sequencer } from "./jam303-sequencer.ts";
import { JamConnectApp } from "../../ts/jamconnect-app.ts";
import { AudioParameterDefinition } from "../../ts/jamconnect-audiograph.ts";
import { SequencerStep } from "../../ts/jamconnect-sequencer.ts";
import { ReductionMeter } from "../../ts/controls/reduction-meter.ts";

declare const lucide: { createIcons(): void } | undefined;

export class Jam303App extends JamConnectApp {
  declare audioGraph: Jam303AudioGraph;
  
  constructor() {
    super("jam303", new Jam303AudioGraph(), {
      visualizerStrokeColor: "#62DF7D",
      visualizerBackgroundColor: "#151B24"
    });

    super.registerServiceWorker("/jam303/jam303-service-worker.js", "/jam303/");
    this.sequencer = new Jam303Sequencer(this.jcClient, this.audioGraph, this.themeColorName);
    this.compReductionMeter = new ReductionMeter(this.audioGraph.devices.effects.compressor, "comp-reductionmeter-canvas", { direction: "Horizontal" });
    this.limiterReductionMeter = new ReductionMeter(this.audioGraph.devices.effects.limiter, "limiter-reductionmeter-canvas", { direction: "Horizontal" });
    
    this.jcClient.connector.onMidiNoteOn = (appName, channel, note, velocity, time) =>
      this.onReceiveMidiNoteOn(appName, channel, note, velocity, time);
    this.jcClient.connector.onMidiControlChange = (
      appName,
      channel,
      controlNumber,
      controlName,
      value,
      time
    ) => this.onReceiveMidiControlChange(appName, channel, controlNumber, controlName, value, time);
  }

  createParameterKnob(
    parameterId: string,
    _parameterControlMapping: AudioParameterDefinition
  ): void {
    const [deviceName, parameterName] = parameterId.split(".");
    const deviceKnobs = document.getElementById(deviceName + "-knobs");
    if (deviceKnobs) {
      deviceKnobs.innerHTML += this.createKnobHtml(deviceName, parameterName);
    }
  }

  createKnobHtml(deviceName: string, parameterName: string): string {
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

  createParameterSwitch(
    parameterId: string,
    parameterControlMapping: AudioParameterDefinition
  ): void {
    const [deviceName, parameterName] = parameterId.split(".");
    const deviceSwitches = document.getElementById(deviceName + "-switches");
    const options = Array.isArray(parameterControlMapping.options)
      ? (parameterControlMapping.options as string[])
      : [];
    const optionNames = Array.isArray(parameterControlMapping.optionNames)
      ? (parameterControlMapping.optionNames as string[])
      : options;

    if (deviceSwitches) {
      deviceSwitches.innerHTML += this.createSwitchHtml(
        deviceName,
        parameterName,
        options,
        optionNames
      );
    }
  }

  createSwitchHtml(
    deviceName: string,
    parameterName: string,
    options: string[],
    optionNames: string[]
  ): string {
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
  
  onAudioInitialized(): void {
    super.onAudioInitialized();
    this.compReductionMeter.start();
    this.limiterReductionMeter.start();
  }
  
  jamConnectNotePlayed(
    _appName: string | undefined,
    _instrument: string | undefined,
    note: string | number,
    velocity: number,
    duration: string,
    time: number
  ): void {
    if (Tone.Transport.state === "started" && this.sequencer && !this.sequencer.isSequenceEmpty()) {
      return;
    }
    this.playNote("tb303", String(note), { accent: velocity === 1, slide: false }, duration, time);
  }

  onReceiveMidiNoteOn(
    appName: string | undefined,
    channel: number | undefined,
    note: string | number | undefined,
    velocity: number | undefined,
    _time: number | undefined
  ): void {
    if (appName !== "jamMIDI" || note === undefined) return;

    console.log("onReceiveMidiNoteOn " + note, appName, channel, velocity);
    this.audioGraph.play303StepNote(note, (velocity ?? 0) > 120, false, "16n", Tone.now());
  }

  onReceiveMidiControlChange(
    appName: string | undefined,
    channel: number | undefined,
    controlNumber: number | undefined,
    controlName: string | undefined,
    value: unknown,
    _time: number | undefined
  ): void {
    if (appName !== "jamMIDI" || controlNumber === undefined || typeof value !== "number") return;

    console.log(
      "onReceiveMidiControlChange " + controlName + " -> " + value,
      appName,
      channel,
      controlNumber
    );
    const parameterId = this.audioGraph.getMidiControlParameter(controlNumber);
    if (parameterId) {
      this.jcClient.isApplyingRemoteUpdate = true;
      try {
        const normalizedValue = value / 127;
        const rangedValue = this.audioGraph.convertNormalizedValue(parameterId, normalizedValue);
        this.applyDeviceParameterChange(appName, parameterId, rangedValue);
      } finally {
        this.jcClient.isApplyingRemoteUpdate = false;
      }
    }
  }

  playNote(
    _instrumentName: string,
    note: string | undefined,
    stepData: SequencerStep,
    duration: string,
    time: number
  ): void {
    if (note === undefined) return;
    this.audioGraph.play303StepNote(
      note,
      Boolean(stepData.accent),
      Boolean(stepData.slide),
      duration,
      time
    );
  }

  async run(): Promise<void> {
    await super.run();

    // Initialize Lucide Icons
    lucide?.createIcons();

    // Receive full-pattern updates from peers
    this.jcClient.connector.onPatternUpdated = (
      _appName,
      instrumentName,
      newPattern,
      presetName
    ) => {
      if (!this.sequencer || !instrumentName) return;
      this.jcClient.isApplyingRemoteUpdate = true;
      try {
        if (Array.isArray(newPattern) && newPattern.length === 16) {
          this.sequencer.instrumentPatterns[instrumentName] = JSON.parse(
            JSON.stringify(newPattern)
          ) as SequencerStep[];
          if (this.sequencer.selectedInstrumentName === instrumentName) {
            if (presetName && this.sequencer.presetSelect) {
              this.sequencer.presetSelect.value = presetName;
            }
            this.sequencer.refresh();
          }
        }
      } finally {
        this.jcClient.isApplyingRemoteUpdate = false;
      }
    };

    // Receive single-step updates from peers
    this.jcClient.connector.onPatternStepUpdated = (
      _appName,
      instrumentName,
      stepIndex,
      stepData
    ) => {
      if (!this.sequencer || !instrumentName || typeof stepIndex !== "number" || !stepData) return;
      this.jcClient.isApplyingRemoteUpdate = true;
      try {
        if (this.sequencer.instrumentPatterns[instrumentName]) {
          this.sequencer.instrumentPatterns[instrumentName][stepIndex] = stepData as SequencerStep;
        }
        if (this.sequencer.selectedInstrumentName === instrumentName) {
          this.sequencer.refreshStep(stepIndex, stepData as SequencerStep);
        }
      } finally {
        this.jcClient.isApplyingRemoteUpdate = false;
      }
    };
  }
}

const app = new Jam303App();
app.run();
