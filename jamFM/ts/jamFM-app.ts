import { JamFMAudioGraph } from "./jamFM-audiograph.ts";
import { JamFMSequencer, JamFMStep } from "./jamFM-sequencer.ts";
import { JamConnectApp } from "../../ts/jamconnect-app.ts";
import { AudioParameterDefinition } from "../../ts/jamconnect-audiograph.ts";
import { SequencerStep } from "../../ts/jamconnect-sequencer.ts";

declare const lucide: { createIcons(): void } | undefined;

export class JamFMApp extends JamConnectApp {
  fmAudioGraph: JamFMAudioGraph;

  constructor() {
    const audioGraph = new JamFMAudioGraph();
    super("jamFM", audioGraph, {
      visualizerStrokeColor: "#FBBF24",
      visualizerBackgroundColor: "#151B24",
      themeColorName: "amber"
    });
    
    this.fmAudioGraph = audioGraph;

    super.registerServiceWorker("/jamFM/jamFM-service-worker.js", "/jamFM/");
    this.sequencer = new JamFMSequencer(this.jcClient, this.fmAudioGraph, this.themeColorName);

    this.jcClient.connector.onMidiNoteOn = (appName, channel, note, velocity, time) =>
      this.onReceiveMidiNoteOn(appName, channel, note, velocity, time);
    this.jcClient.connector.onMidiNoteOff = (appName, channel, note, time) =>
      this.onReceiveMidiNoteOff(appName, channel, note, time);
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
    const paramsContainer = deviceKnobs?.querySelector(".params-container");
    if (paramsContainer) {
      paramsContainer.innerHTML += this.createKnobHtml(deviceName, parameterName);
    }
  }

  createKnobHtml(deviceName: string, parameterName: string): string {
    return `
      <div class="device-knob flex flex-col items-center gap-gutter-xs">
        <span class="font-label text-label-sm uppercase tracking-wider text-light-on-surface">${parameterName.toUpperCase()}</span>
        <div class="w-14 h-14 rounded-full metal-knob-bezel p-1 flex items-center justify-center">
          <div id="${deviceName}.${parameterName}" data-value="1" class="knob-dial w-full h-full rounded-full bg-oled-surface border border-oled-outline relative">
            <span class="absolute top-1 left-1/2 -translate-x-1/2 w-1 h-3 rounded-full bg-oled-gold"></span>
          </div>
        </div>
        <span class="non-mixer-element font-mono text-mono-sm tabular-nums text-light-on-surface" data-parameter="${deviceName}.${parameterName}">--</span>
      </div>`;
  }

  createParameterSwitch(
    parameterId: string,
    parameterControlMapping: AudioParameterDefinition
  ): void {
    const [deviceName, parameterName] = parameterId.split(".");
    const deviceKnobs = document.getElementById(deviceName + "-knobs");
    const paramsContainer = deviceKnobs?.querySelector(".params-container");
    const options = Array.isArray(parameterControlMapping.options)
      ? (parameterControlMapping.options as Array<string | number>)
      : [];
    const optionNames = Array.isArray(parameterControlMapping.optionNames)
      ? (parameterControlMapping.optionNames as string[])
      : options.map(String);

    if (paramsContainer) {
      paramsContainer.innerHTML += this.createSwitchHtml(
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
    options: Array<string | number>,
    optionNames: string[]
  ): string {
    const isGrid = options.length > 3;
    let buttonsHtml = "";
    options.forEach((option, index) => {
      const activeClass = index === 0 ? "active-led " : "";
      const label = optionNames[index] ?? String(option);
      buttonsHtml += `<button data-parameter="${deviceName}.${parameterName}" data-value="${option}" class="${activeClass}studio-switch-btn tactile-key px-2 py-1 rounded-xs border border-metal-silver-border font-mono text-mono-sm uppercase text-light-on-surface">${label}</button>`;
    });

    const containerClass = isGrid
      ? "grid grid-cols-3 gap-gutter-xs"
      : "inline-flex rounded-sm bg-metal-silver-dark border border-metal-silver-border p-gutter-xs gap-gutter-xs";

    return `
      <div class="device-switch flex flex-col items-center gap-gutter-xs">
        <span class="font-label text-label-sm uppercase tracking-wider text-light-on-surface">${parameterName.toUpperCase()}</span>
        <div id="${deviceName}.${parameterName}" class="${containerClass}">${buttonsHtml}</div>
      </div>`;
  }

  onReceiveMidiNoteOn(
    appName: string | undefined,
    channel: number | undefined,
    note: string | number | undefined,
    velocity: number | undefined,
    time: number | undefined
  ): void {
    if (appName !== "jamMIDI" || note === undefined) return;

    console.log("onReceiveMidiNoteOn " + note, appName, channel, velocity);
    this.fmAudioGraph.startNote(note, (velocity ?? 100) / 127, time ?? Tone.now());
  }

  onReceiveMidiNoteOff(
    appName: string | undefined,
    channel: number | undefined,
    note: string | number | undefined,
    time: number | undefined
  ): void {
    if (appName !== "jamMIDI") return;

    console.log("onReceiveMidiNoteOff " + note, appName, channel, time);
    this.fmAudioGraph.stopNote(time ?? Tone.now());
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
    const parameterId = this.fmAudioGraph.getMidiControlParameter(controlNumber);
    if (parameterId) {
      this.jcClient.isApplyingRemoteUpdate = true;
      try {
        const normalizedValue = value / 127;
        const rangedValue = this.fmAudioGraph.convertNormalizedValue(parameterId, normalizedValue);
        this.applyDeviceParameterChange(appName, parameterId, rangedValue);
      } finally {
        this.jcClient.isApplyingRemoteUpdate = false;
      }
    }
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
    this.playNote("fm", String(note), { accent: velocity === 1, velocity }, duration, time);
  }

  playNote(
    _instrumentName: string,
    note: string | undefined,
    stepData: SequencerStep,
    duration: string,
    time: number
  ): void {
    if (note === undefined) return;
    const fmStep = stepData as JamFMStep;
    const velocity = typeof fmStep.velocity === "number" ? fmStep.velocity : fmStep.accent ? 1 : 0.8;
    const stepDuration = fmStep.duration ?? duration;
    this.fmAudioGraph.playNote(note, velocity, Boolean(fmStep.slide), stepDuration, time);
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

const app = new JamFMApp();
app.run();
