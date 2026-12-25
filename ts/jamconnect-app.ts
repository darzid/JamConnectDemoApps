import {
  JamConnectClient,
  JamConnectClientState
} from "https://darzid.github.io/JamConnect/jamconnect.ts";
import {
  AudioGraphBase,
  AudioGraphParameterValues,
  AudioParameterDefinition
} from "./jamconnect-audiograph.ts";
import {
  SequencerBase,
  InstrumentPatterns,
  SequencerStep
} from "./jamconnect-sequencer.ts";
import { Visualizer } from "./controls/visualizer.ts";
import { LevelMeter } from "./controls/level-meter.ts";
import { TabControl } from "./controls/tabcontrol.ts";
import { Knob } from "./controls/knob.ts";
import { Switch } from "./controls/switch.ts";
import { Toggle } from "./controls/toggle.ts";

const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];


export interface JamConnectAppOptions {
  themeColorName?: string;
  visualizerStrokeColor?: string;
  visualizerBackgroundColor?: string;
  enableLogging?: boolean;
}

export interface JamConnectSnapshot {
  pattern?: InstrumentPatterns;
  parameters?: AudioGraphParameterValues;
  bpm?: number;
  swingPct?: number;
  [key: string]: unknown;
}

export interface ParameterControlsRegistry {
  knobs: Record<string, Knob>;
  switches: Record<string, Switch>;
  toggles: Record<string, Toggle>;
}

export interface BeatTimestamp {
  position: string | number;
  timestamp: number;
}

export class JamConnectApp {
  ccMap: Record<number, string> = {};
  currentStep = 0;
  parameterControls: ParameterControlsRegistry = {
    knobs: {},
    switches: {},
    toggles: {}
  };

  appName: string;
  audioGraph: AudioGraphBase;
  themeColorName: string;
  swRegistration?: ServiceWorkerRegistration;
  lastBeatTimes: BeatTimestamp[] = [];

  displayTempo: HTMLElement | null;
  playLed: HTMLElement | null;

  inviteBtn: HTMLButtonElement | null;
  joinBtn: HTMLButtonElement | null;
  resyncBtn: HTMLButtonElement | null;
  playBtn: HTMLButtonElement | null;
  stopBtn: HTMLButtonElement | null;

  volumeSlider: HTMLInputElement | null;
  volumeVal: HTMLElement | null;

  tempoSlider: HTMLInputElement | null;
  tempoVal: HTMLInputElement | null;

  swingSlider: HTMLInputElement | null;
  swingVal: HTMLElement | null;

  placeholder: HTMLElement | null;
  displayStep: HTMLElement | null;
  jamBadge: HTMLElement | null;

  midiInputSelect: HTMLSelectElement | null;
  midiInputDot: HTMLElement | null;
  midiOutputSelect: HTMLSelectElement | null;
  midiOutputDot: HTMLElement | null;
  latencyCompensationSlider: HTMLElement | null;

  tabControl: TabControl;
  activeMidiInput: MIDIInput | null;
  
  visualizer: Visualizer;
  vuMeter: LevelMeter;
  jcClient: JamConnectClient;
  prevState: JamConnectClientState | null;

  private _sequencer: SequencerBase | null;

  constructor(appName: string, audioGraph: AudioGraphBase, options: JamConnectAppOptions = {}) {
    this.appName = appName;
    this.audioGraph = audioGraph;
    this.audioGraph.onAudioInitialized = () => this.onAudioInitialized();

    this.audioGraph.toDestination();
    this._sequencer = null;

    this.themeColorName = options.themeColorName || "emerald";
    this.displayTempo = document.getElementById("display-tempo");
    this.playLed = document.getElementById("play-led");

    this.inviteBtn = document.getElementById("invite-btn") as HTMLButtonElement | null;
    this.joinBtn = document.getElementById("join-btn") as HTMLButtonElement | null;
    this.resyncBtn = document.getElementById("resync-btn") as HTMLButtonElement | null;
    this.playBtn = document.getElementById("play-btn") as HTMLButtonElement | null;
    this.stopBtn = document.getElementById("stop-btn") as HTMLButtonElement | null;

    this.volumeSlider = document.getElementById("volume-slider") as HTMLInputElement | null;
    this.volumeVal = document.getElementById("volume-val");

    this.tempoSlider = document.getElementById("tempo-slider") as HTMLInputElement | null;
    this.tempoVal = document.getElementById("tempo-val") as HTMLInputElement | null;

    this.swingSlider = document.getElementById("swing-slider") as HTMLInputElement | null;
    this.swingVal = document.getElementById("swing-val");

    this.placeholder = document.getElementById("vis-placeholder");
    this.placeholder.innerText = "[AUDIO ENGINE INACTIVE]";
    this.displayStep = document.getElementById("display-step");

    this.jamBadge = document.getElementById("jam-badge");

    this.midiInputSelect = document.getElementById("midi-input-select") as HTMLSelectElement | null;
    this.midiOutputSelect = document.getElementById("midi-output-select") as HTMLSelectElement | null;
    this.midiInputDot = document.getElementById("midi-input-dot");
    this.midiOutputDot = document.getElementById("midi-output-dot");
		this.latencyCompensationSlider = document.getElementById("latency-compensation") as HTMLInputElement | null;
		this.latencyCompensation = this.latencyCompensationSlider ? this.latencyCompensationSlider.value : 0;
		this.latencyCompensationSlider.addEventListener("input", ()=> { 
			this.latencyCompensation = this.latencyCompensationSlider.value;
			document.getElementById("latency-compensation-value").innerHTML = this.latencyCompensation;
		});
		
    this.tabControl = new TabControl();

    this.activeMidiInput = null;
    this.visualizer = new Visualizer(this.audioGraph.output, "visualizer-canvas", {
      strokeColor: options.visualizerStrokeColor || "#22c55e",
      bgColor: options.visualizerBackgroundColor || "#091209"
    });
    this.vuMeter = new LevelMeter(this.audioGraph, "levelmeter-canvas");

    this.jcClient = new JamConnectClient(
      appName,
      document.getElementById("jamconnect"),
      options.enableLogging || false
    );
    this.jcClient.connector.getFullStateSnapshot = () => this.getFullStateJamConnectSnapshot();
    this.jcClient.connector.applyFullStateSnapshot = (remoteAppName, snapshot) =>
      this.applyFullStateJamConnectSnapshot(remoteAppName, snapshot as JamConnectSnapshot);
    this.jcClient.connector.onMasterSettingUpdated = (remoteAppName, setting, value) =>
      this.applyJamConnectMasterSettingUpdate(remoteAppName, setting ?? "", value);
    this.jcClient.connector.onDeviceParameterChanged = (
      remoteAppName,
      paramName,
      value,
      normalizedValue
    ) =>
      this.applyJamConnectDeviceParameterChange(
        remoteAppName,
        paramName ?? "",
        value,
        normalizedValue
      );
    this.jcClient.connector.onPatternUpdated = (
      remoteAppName,
      instrumentName,
      pattern,
      presetName
    ) =>
      this.applyJamConnectPatternUpdate(
        remoteAppName,
        instrumentName ?? "",
        pattern as SequencerStep[],
        presetName ?? null
      );
    this.jcClient.connector.onPatternStepUpdated = (
      remoteAppName,
      instrumentName,
      stepIndex,
      stepData
    ) =>
      this.applyJamConnectPatternStepUpdate(
        remoteAppName,
        instrumentName ?? "",
        stepIndex ?? 0,
        stepData as SequencerStep
      );
    this.jcClient.onStateChanged = (state) => this.onStateChanged(state);
    this.prevState = null;

    this.createParameterControls();
  }

  get sequencer(): SequencerBase | null {
    return this._sequencer;
  }
  set sequencer(value: SequencerBase | null) {
    this._sequencer = value;
    if (this._sequencer) {
      this._sequencer.onBpmChangeRequest = (bpm) => this.updateBpm(bpm);
      this._sequencer.onSwingChangeRequest = (swing) => this.updateSwing(swing);
      this._sequencer.onParameterChangeRequest = (deviceName, parameterName, parameterValue) =>
        this.onParameterChangeRequest(deviceName, parameterName, parameterValue);
    }
  }

  get activeMidiOutput() : MIDIOutput | null { return this.audioGraph.activeMidiOutput; }
  set activeMidiOutput(value: MIDIOutput | null) { this.audioGraph.activeMidiOutput = value; }
  
  registerServiceWorker(path: string, scope: string): void {
    if (location.origin !== "file://") {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker
          .register(path, { scope })
          .then((registration) => {
            this.swRegistration = registration;
          })
          .catch((error) => {
            console.error(`Registration failed with ${error}`);
          });
      }
    }
  }

  //// ------------------------
  //// UI SETUP METHODS
  //// ------------------------
  createParameterControls(): void {
    Object.keys(this.audioGraph.params).forEach((deviceName) => {
      this.audioGraph.getDeviceByName(deviceName);
      Object.keys(this.audioGraph.params[deviceName]).forEach((parameterName) => {
        const parameterControlMapping = this.audioGraph.params[deviceName][parameterName];
        const parameterId = `${deviceName}.${parameterName}`;

        if (parameterControlMapping.range) {
          this.createParameterKnob(parameterId, parameterControlMapping);
        } else if (parameterControlMapping.options) {
          this.createParameterSwitch(parameterId, parameterControlMapping);
        } else if (parameterControlMapping.boolean === true) {
          this.createParameterToggle(parameterId, parameterControlMapping);
        } else {
          throw new Error("Unknown parameter definition " + parameterId);
        }
      });
    });
  }

  createParameterKnob(
    _parameterId: string,
    _parameterControlMapping: AudioParameterDefinition
  ): void {}

  createParameterSwitch(
    _parameterId: string,
    _parameterControlMapping: AudioParameterDefinition
  ): void {}

  createParameterToggle(
    _parameterId: string,
    _parameterControlMapping: AudioParameterDefinition
  ): void {}

  setupParameterControls(): void {
    
    Object.keys(this.audioGraph.params).forEach((deviceName) => {
      const device = this.audioGraph.getDeviceByName(deviceName);
      Object.keys(this.audioGraph.params[deviceName]).forEach((parameterName) => {
        const parameterControlMapping = this.audioGraph.params[deviceName][parameterName];
        const parameterId = `${deviceName}.${parameterName}`;
        const defaultValue = AudioGraphBase.getDeviceParameterValue(
          device,
          parameterControlMapping.deviceParameter
        );

        if (parameterControlMapping.range) {
          this.setupParameterKnob(parameterId, parameterControlMapping, Number(defaultValue ?? 0));
        } else if (parameterControlMapping.options) {
          this.setupParameterSwitch(
            parameterId,
            parameterControlMapping,
            String(parameterControlMapping.value ?? "")
          );
        } else if (parameterControlMapping.boolean === true) {
          this.setupParameterToggle(parameterId, parameterControlMapping, Boolean(defaultValue));
        } else {
          throw new Error("Unknown parameter definition " + parameterId);
        }
      });
    });
    console.log("test")
  }

  setupParameterKnob(
    parameterId: string,
    parameterControlMapping: AudioParameterDefinition,
    defaultValue: number
  ): void {
    const min = parameterControlMapping.range?.min ?? 0;
    const max = parameterControlMapping.range?.max ?? 1;
    const displayValueMultiplier = parameterControlMapping.range?.displayValueMultiplier ?? 1;
    const displayValueUnit = parameterControlMapping.range?.displayValueUnit
      ? " " + parameterControlMapping.range.displayValueUnit
      : "";
    const step = parameterControlMapping.range.step ? parameterControlMapping.range.step : null;

    const onParamKnobChange = (parameterValue: number): void => {
      const parameterDisplayValue = `${(parameterValue * displayValueMultiplier).toFixed(2)}${displayValueUnit}`;
      this.onParameterChange(
        parameterId,
        parameterControlMapping,
        parameterValue,
        parameterDisplayValue
      );
    };

    this.parameterControls.knobs[parameterId] = new Knob(
      parameterId,
      onParamKnobChange,
      defaultValue,
      min,
      max,
      step
    );
  }

  setupParameterSwitch(
    parameterId: string,
    parameterControlMapping: AudioParameterDefinition,
    defaultValue: string
  ): void {
    const onParamSwitchChange = (parameterValue: string | null): void => {
      this.onParameterChange(
        parameterId,
        parameterControlMapping,
        parameterValue,
        parameterValue ?? ""
      );
    };

    this.parameterControls.switches[parameterId] = new Switch(
      parameterId,
      onParamSwitchChange,
      defaultValue
    );
  }

  setupParameterToggle(
    parameterId: string,
    parameterControlMapping: AudioParameterDefinition,
    defaultValue: boolean
  ): void {
    const onParamToggleChange = (parameterValue: boolean): void => {
      this.onParameterChange(
        parameterId,
        parameterControlMapping,
        parameterValue,
        String(parameterValue)
      );
    };

    this.parameterControls.toggles[parameterId] = new Toggle(
      parameterId,
      onParamToggleChange,
      defaultValue
    );
  }

  onParameterChangeRequest(
    deviceName: string,
    parameterName: string,
    parameterValue: unknown
  ): void {
    const parameterId = `${deviceName}.${parameterName}`;
    if (this.parameterControls.knobs[parameterId]) {
      this.parameterControls.knobs[parameterId].value = Number(parameterValue);
    } else if (this.parameterControls.switches[parameterId]) {
      this.parameterControls.switches[parameterId].value = String(parameterValue);
    } else if (this.parameterControls.toggles[parameterId]) {
      this.parameterControls.toggles[parameterId].value = Boolean(parameterValue);
    } else {
      throw new Error("Cannot find parameter control " + parameterId);
    }
  }

  onParameterChange(
    parameterId: string,
    _parameterControlMapping: AudioParameterDefinition,
    parameterValue: unknown,
    parameterDisplayValue: string | null = null
  ): void {
    this.audioGraph.updateParameterValue(parameterId, parameterValue);
    if (this.activeMidiOutput) {
      console.log("onParameterChange", parameterValue, _parameterControlMapping)
      if (_parameterControlMapping.midiControlMapping) {
        const midiValue = this.audioGraph.getMidiValue(parameterId, parameterValue);
        this.activeMidiOutput.sendControlChange(_parameterControlMapping.midiControlMapping, midiValue, 1);
      }
      
    }
    if (!this.jcClient.isApplyingRemoteUpdate) {
      this.jcClient.connector.sendDeviceParameterChange(
        parameterId,
        parameterValue,
        typeof parameterValue === "number" ? parameterValue : null
      );
    }

    const valueDisplayElement = document.querySelector<HTMLSpanElement>(
      `span[data-parameter="${parameterId}"]`
    );
    if (valueDisplayElement) {
      valueDisplayElement.textContent =
        parameterDisplayValue == null ? String(parameterValue) : parameterDisplayValue;
    }
  }

  //// ------------------------
  //// JAM CONNECT SYNC METHODS
  //// ------------------------

  getFullStateJamConnectSnapshot(): JamConnectSnapshot {
    const snapshot: JamConnectSnapshot = {};
    this.addAppSpecificDataToJamConnectSnapshot(snapshot);
    this.addCommonDataToJamConnectSnapshot(snapshot);
    return snapshot;
  }

  addCommonDataToJamConnectSnapshot(snapshot: JamConnectSnapshot): JamConnectSnapshot {
    if (this.sequencer) {
      snapshot.pattern = this.sequencer.instrumentPatterns;
    }
    snapshot.parameters = { ...this.audioGraph.getParameterValues() };
    snapshot.bpm = Math.round(Tone.Transport.bpm.value);
    snapshot.swingPct = Math.round((Tone.Transport.swing || 0) * 100);
    return snapshot;
  }

  addAppSpecificDataToJamConnectSnapshot(_snapshot: JamConnectSnapshot): void {}

  applyFullStateJamConnectSnapshot(
    appName: string | undefined,
    snapshot: JamConnectSnapshot | null | undefined
  ): void {
    console.log("applyFullStateJamConnectSnapshot");
    if (!snapshot) return;

    this.jcClient.isApplyingRemoteUpdate = true;
    try {
      this.applyCommonDataUpdatesFromJamConnectSnapshot(appName, snapshot);
      this.applyAppSpecificDataUpdatesFromJamConnectSnapshot(appName, snapshot);
    } finally {
      this.jcClient.isApplyingRemoteUpdate = false;
    }
  }

  applyCommonDataUpdatesFromJamConnectSnapshot(
    appName: string | undefined,
    snapshot: JamConnectSnapshot
  ): void {
    console.log("applyCommonDataUpdatesFromJamConnectSnapshot");
    this.applyPatternUpdateFromJamConnectSnapshot(appName, snapshot.pattern);
    this.applyDeviceParameterChangesFromJamConnectSnapshot(appName, snapshot.parameters);
    this.applyTransportUpdatesFromJamConnectSnapshot(appName, snapshot.bpm, snapshot.swingPct);
  }

  applyPatternUpdateFromJamConnectSnapshot(
    _appName: string | undefined,
    snapshotPattern: InstrumentPatterns | SequencerStep[] | undefined
  ): void {
    if (this.sequencer && Array.isArray(snapshotPattern) && snapshotPattern.length === 16) {
      this.sequencer.instrumentPatterns = JSON.parse(
        JSON.stringify(snapshotPattern)
      ) as InstrumentPatterns;
      this.sequencer.refresh();
    }
  }

  applyDeviceParameterChangesFromJamConnectSnapshot(
    appName: string | undefined,
    snapshotParamValues: Record<string, unknown> | undefined
  ): void {
    if (snapshotParamValues) {
      Object.entries(snapshotParamValues).forEach(([parameterId, value]) => {
        this.applyDeviceParameterChange(appName, parameterId, value);
      });
    }
  }

  applyDeviceParameterChange(
    _appName: string | undefined,
    parameterId: string,
    value: unknown
  ): void {
    if (this.parameterControls.knobs[parameterId] && typeof value === "number") {
      this.parameterControls.knobs[parameterId].value = value;
    } else if (this.parameterControls.switches[parameterId]) {
      this.parameterControls.switches[parameterId].value = String(value);
    } else if (this.parameterControls.toggles[parameterId]) {
      this.parameterControls.toggles[parameterId].value = Boolean(value);
    }
  }

  applyTransportUpdatesFromJamConnectSnapshot(
    _appName: string | undefined,
    snapshotBpm: number | undefined,
    snapshotSwingPct: number | undefined
  ): void {
    if (typeof snapshotBpm === "number") {
      this.updateBpm(snapshotBpm);
    }
    if (typeof snapshotSwingPct === "number") {
      this.updateSwing(snapshotSwingPct);
    }
  }

  applyJamConnectPatternUpdate(
    _appName: string | undefined,
    instrumentName: string,
    pattern: SequencerStep[],
    _presetName: string | null
  ): void {
    if (!this.sequencer) return;
    this.sequencer.instrumentPatterns[instrumentName] = JSON.parse(
      JSON.stringify(pattern)
    ) as SequencerStep[];
    if (this.sequencer.selectedInstrumentName === instrumentName) {
      this.sequencer.refresh();
    }
  }

  applyJamConnectPatternStepUpdate(
    _appName: string | undefined,
    instrumentName: string,
    stepIndex: number,
    stepData: SequencerStep
  ): void {
    if (!this.sequencer || !this.sequencer.instrumentPatterns[instrumentName]) return;
    this.sequencer.instrumentPatterns[instrumentName][stepIndex] = stepData;
    if (this.sequencer.selectedInstrumentName === instrumentName) {
      this.sequencer.refresh();
    }
  }

  applyAppSpecificDataUpdatesFromJamConnectSnapshot(
    _appName: string | undefined,
    _snapshot: JamConnectSnapshot
  ): void {}

  applyJamConnectMasterSettingUpdate(
    appName: string | undefined,
    setting: string,
    value: unknown
  ): void {
    this.jcClient.isApplyingRemoteUpdate = true;
    try {
      if (setting === "swing") {
        const pct = parseFloat(String(value));
        this.updateSwing(pct / 100);
      } else {
        this.applyAppSpecificJamConnectMasterSettingUpdate(appName, setting, value);
      }
    } finally {
      this.jcClient.isApplyingRemoteUpdate = false;
    }
  }

  applyAppSpecificJamConnectMasterSettingUpdate(
    _appName: string | undefined,
    _setting: string,
    _value: unknown
  ): void {}

  applyJamConnectDeviceParameterChange(
    appName: string | undefined,
    parameterId: string,
    value: unknown,
    normalizedValue?: number | null
  ): void {
    this.jcClient.isApplyingRemoteUpdate = true;
    try {
      const targetVal = typeof normalizedValue === "number" ? normalizedValue : value;
      this.applyDeviceParameterChange(appName, parameterId, targetVal);
    } finally {
      this.jcClient.isApplyingRemoteUpdate = false;
    }
  }

  //// ------------------------
  //// COMMON UI UPDATE METHODS
  //// ------------------------
  updateVolume(volume: number | string): void {
    const numericVolume = typeof volume === "number" ? volume : parseFloat(volume);
    this.audioGraph.volume = numericVolume / 100.0;
    if (this.volumeVal) {
      this.volumeVal.textContent = String(volume);
    }
  }

  updateBpm(bpm: number | string): void {
    const numericBpm = typeof bpm === "number" ? bpm : parseFloat(bpm);
    if (numericBpm === Tone.Transport.bpm.value) return;
    if (this.tempoSlider) this.tempoSlider.value = String(numericBpm);
    if (this.tempoVal) this.tempoVal.value = String(numericBpm);
    if (this.displayTempo) this.displayTempo.textContent = `${numericBpm} BPM`;

    if (!this.jcClient.isApplyingRemoteUpdate) {
      this.jcClient.bpm = numericBpm;
    }
  }

  updateSwing(swingPercentage: number): void {
    if (this.swingSlider) this.swingSlider.value = String(Math.round(swingPercentage));
    if (this.swingVal) this.swingVal.textContent = `${swingPercentage}%`;
    Tone.Transport.swing = swingPercentage / 100;
    Tone.Transport.swingSubdivision = "16n";

    if (!this.jcClient.isApplyingRemoteUpdate) {
      this.jcClient.connector.sendMasterSettingUpdate("swing", swingPercentage);
    }
  }

  updateTransportUI(isPlaying: boolean): void {
    if (isPlaying) {
      if (this.stopBtn) this.stopBtn.style.display = "flex";
      if (this.playBtn) this.playBtn.style.display = "none";
      if (this.playLed) {
        this.playLed.className = `w-3 h-3 rounded-full bg-${this.themeColorName}-500 shadow-md shadow-${this.themeColorName}-500/80 animate-pulse`;
      }
    } else {
      this.currentStep = 0;
      if (this.stopBtn) this.stopBtn.style.display = "none";
      if (this.playBtn) this.playBtn.style.display = "flex";
      if (this.playLed) {
        this.playLed.className = "w-3 h-3 rounded-full bg-slate-800 border border-slate-700";
      }
      document.querySelectorAll<HTMLElement>('[id^="step-led-"]').forEach((led) => {
        led.className = "w-3 h-3 rounded-full bg-slate-950 border border-slate-800";
      });
      if (this.displayStep) {
        this.displayStep.textContent = "STEP: 01/16";
        this.displayStep.classList.remove("highlight");
      }
    }
  }

  onStateChanged(state: JamConnectClientState): void {
    if (this.prevState && JSON.stringify(this.prevState) === JSON.stringify(state)) {
      return;
    }
    this.prevState = state;

    if (this.inviteBtn) {
      this.inviteBtn.disabled = !state.canInvite || state.isInviting;
      this.inviteBtn.classList.toggle("active", state.userRole === "Host");
    }
    if (this.joinBtn) {
      this.joinBtn.disabled = !state.canJoin || state.isJoining;
      this.joinBtn.classList.toggle("active", state.userRole === "Guest");
    }
    if (this.resyncBtn) {
      this.resyncBtn.style.display =
        state.userRole === "Host" && state.isPlaying ? "flex" : "none";
    }
    if (this.playBtn) {
      this.playBtn.disabled = !state.canStart || state.isPlaying;
    }
    if (this.stopBtn) {
      this.stopBtn.disabled = !state.canStop;
    }
    if (this.tempoSlider) {
      this.tempoSlider.disabled = !state.canChangeBpm;
    }
    if (this.tempoVal) {
      this.tempoVal.disabled = !state.canChangeBpm;
    }

    this.updateTransportUI(state.isPlaying);
    this.updateBpm(state.bpm);

    if (this.jamBadge) {
      if (state.userRole) {
        this.jamBadge.classList.remove("hidden");
        this.jamBadge.textContent =
          state.userRole === "Host"
            ? `HOST (${state.sessionId || ""})`
            : `JAM (${state.sessionId || ""})`;
      } else {
        this.jamBadge.classList.add("hidden");
      }
    }
  }

  onAudioInitialized(): void {
    if (this.placeholder) this.placeholder.style.display = "none";
    this.visualizer.start();
    this.vuMeter.start();
  }

  onSwingChanged(_swing: number): void {}

  //// ------------------------
  //// MIDI METHODS
  //// ------------------------
  async initWebMidi(): Promise<void> {
    console.log("init web midi")
    
    try {
      if (!await WebMidi.enable()) 
        throw "Cannot enable WebMidi";
      
      const updateDevices = (): void => {
        if (!this.midiInputSelect && !this.midiOutputSelect) return;

        const inputs = Array.from(WebMidi.inputs.values());
        this.midiInputSelect.innerHTML = '<option value="">No Input</option>';
        this.midiInputSelect.innerHTML += inputs
          .map((inp) => `<option value="${inp.id}">${inp.name || "MIDI Input"}</option>`)
          .join("");

        if (inputs.length > 0) {
          if (this.midiInputDot) {
            this.midiInputDot.className = `w-2 h-2 rounded-full bg-${this.themeColorName}-400 shadow-sm shadow-${this.themeColorName}-400`;
          }
          if (!this.activeMidiInput) {
            this.activeMidiInput = inputs[0];
            this.activeMidiInput.onmidimessage = async (event: MIDIMessageEvent) =>
              await this.handleHardwareMidiMessage(event);
          }
        } else {
          if (this.midiInputDot) this.midiInputDot.className = "w-2 h-2 rounded-full bg-slate-500";
          this.activeMidiInput = null;
        }
        
        const outputs = Array.from(WebMidi.outputs.values());
        this.midiOutputSelect.innerHTML = '<option value="">No Output</option>';
        this.midiOutputSelect.innerHTM += outputs
          .map((outp) => `<option value="${outp.id.replace(":", "_")}">${outp.name || "MIDI Output"}</option>`)
          .join("");

        if (outputs.length > 0) {
          if (this.midiOutputDot) {
            this.midiOutputDot.className = `w-2 h-2 rounded-full bg-${this.themeColorName}-400 shadow-sm shadow-${this.themeColorName}-400`;
          }
          if (!this.activeMidiOutput) {
            if (this.activeMidiInput) {
              try {
                console.log("Finding matching midi output for input " + this.activeMidiInput.name);
                this.activeMidiOutput = outputs.find(output => output.name === this.activeMidiInput.name);
                if (this.activeMidiOutput == null) {
                  console.log("creating midi output logger"),
                  this.activeMidiOutput = new AppMidiOutput("MidiDebug", "MIDI Debug");
                }
                //this.midiOutputSelect.value = this.activeMidiOutput.id;
                let options = this.midiOutputSelect.querySelectorAll("option");
                options.forEach(opt => {
                  if (opt.value == this.activeMidiOutput.id.replace(":", "_")) {
                    opt.selected = true;
                  }
                });
              }
              catch (err) {
                console.error("Error setting up Midi outputs", err, err.message, err.source, err.error);
                alert("Error: " + err.message + ", " + err.source + ":" + err.lineNumber);
              }
            }
            
            if (this.activeMidiOutput == null) {
              console.log("Selecting first midi output");
              this.activeMidiOutput = outputs[0];
            }
          }
        } else {
          if (this.midiOutputDot) this.midiInputDot.className = "w-2 h-2 rounded-full bg-slate-500";
          this.activeMidiOutput = new AppMidiOutput("MidiDebug", "MIDI Debug");
        }
      };

      if (this.midiInputSelect) {
        this.midiInputSelect.addEventListener("change", () => {
          if (this.activeMidiInput) this.activeMidiInput.onmidimessage = null;
          
          if (this.midiInputSelect!.value)
            this.activeMidiInput = WebMidi.getInputById(this.midiInputSelect!.value);
          else
            this.activeMidiInput = null;
            
          if (this.activeMidiInput) {
            this.activeMidiInput.onmidimessage = async (event: MIDIMessageEvent) =>
              await this.handleHardwareMidiMessage(event);
          }
        });
      }

      if (this.midiOutputSelect) {
        this.midiOutputSelect.addEventListener("change", () => {
          console.log("Changing midi output")
          if (this.midiOutputSelect.value)
            this.activeMidiOutput = WebMidi.getOutputById(this.midiOutputSelect!.value);
          else
            this.activeMidiOutput = null;
        });
      }
      WebMidi.onstatechange = updateDevices;
      updateDevices();
    } catch (err) {
      console.warn("Web MIDI not enabled:", err);
    }
    console.log("init web midi done")
  }

  async handleHardwareMidiMessage(event: MIDIMessageEvent): Promise<void> {
    if (!event.data || event.data.length < 3) return;
    const [status, data1, data2] = event.data;
    console.log("Hardware MIDI status " + status)
    if (status === 0xFA) {
      await this.startTransport();
      return;
    }
    else if (status === 0xFC) {
      await this.stopTransport();
      return;
    }
    const channelCommand = status & 0xf0;

    console.log("Hardware MIDI channel command " + channelCommand)
    
    if (channelCommand === 0x90 && data2 > 0) {
      await this.audioGraph.initializeAudio();
      const noteName = this.midiNoteToName(data1);
      const velocity = data2 / 127;
      const isAccent = data2 >= 100;
      const snapSelect = document.getElementById("jam-snap-select") as HTMLSelectElement | null;
      const snapStrength = snapSelect ? parseFloat(snapSelect.value) : 0.5;
      this.jcClient.connector.triggerPad(
        this.appName,
        isAccent ? "303-accent" : "303",
        noteName,
        velocity,
        snapStrength,
        { accent: isAccent }
      );
    }
    // Control Change (0xB0) -> Map common MIDI CCs to Knobs
    else if (channelCommand === 0xb0) {
      const parameterId = this.audioGraph.getMidiControlParameter(data1);
      if (parameterId) {
        const normalizedValue = data2 / 127;
        const rangedValue = this.audioGraph.convertNormalizedValue(parameterId, normalizedValue);
        this.applyDeviceParameterChange("midi", parameterId, rangedValue);
      }
    }
  }

  midiNoteToName(midiNumber: number): string {
    const octave = Math.floor(midiNumber / 12) - 1;
    const noteName = NOTES[midiNumber % 12];
    return `${noteName}${Math.max(1, Math.min(4, octave))}`;
  }

  playNote(
    _instrumentName: string,
    _note: string | undefined,
    _stepData: SequencerStep,
    _duration: string,
    _time: number
  ): void {}

  async startTransport(): void {
    await this.audioGraph.initializeAudio();
    if (!this.audioGraph.start()) return;
    
    await this.jcClient.startTransport();
    if (this.activeMidiOutput) {
      await this.startMidiClock(96);
    }
  }
  
  async startMidiClock(pulsesPerMeasure = 96) {
    let bpm = Tone.Transport.bpm.value;
    
    // Standard 4/4 MIDI clock: 24 PPQN * 4 beats = 96 pulses/measure
    // For literally 24 pulses/measure in 4/4, pass pulsesPerMeasure = 24
    const msPerMeasure = (60000 / bpm) * 4;
    const msPerPulse = msPerMeasure / pulsesPerMeasure;
    const POLL_MS = 25;       // Check queue every 25ms
  
    let nextPulseTime = performance.now();
  
    var startMessage = [0xFA];
    this.activeMidiOutput.send(startMessage);
    // Optional: send MIDI Start (0xFA) to sync transport
    /*
    try {
      if (this.activeMidiOutput)
        this.activeMidiOutput.send([0xFA], nextPulseTime);
    }
    catch (err) {
      alert("Error while sending MIDI start: " + err )
      throw err;
    }
    */
    
    this.midiClockTimer = setInterval(() => {
      const now = performance.now();
      while (nextPulseTime < now - this.latencyCompensation) {
        this.activeMidiOutput.send([0xF8], nextPulseTime); // 0xF8 = Timing Clock
        nextPulseTime += msPerPulse;
      }
    }, POLL_MS);
  }

  async stopTransport(): void {
    await this.jcClient.stopTransport();
    this.audioGraph.stop();
    if (this.activeMidiOutput) {
      clearInterval(this.midiClockTimer);
      this.activeMidiOutput.send([0xFC]);
    }
  }
  
  //// ------------------------
  //// MAIN APP RUN METHOD
  //// ------------------------
  async run(): Promise<void> {
    this.setupParameterControls();
    console.log("params done")
    this.tabControl.render();

    await this.initWebMidi();

    this.playBtn.addEventListener("click", async () => {
      await this.startTransport();
    });

    this.stopBtn?.addEventListener("click", async () => {
      await this.stopTransport();
    });

    if (this.stopBtn) {
      this.stopBtn.style.display = "none";
    }

    this.inviteBtn?.addEventListener("click", async () => {
      await this.audioGraph.initializeAudio();
      await this.jcClient.invite();
    });

    this.joinBtn?.addEventListener("click", async () => {
      await this.audioGraph.initializeAudio();
      await this.jcClient.join();
    });

    this.resyncBtn?.addEventListener("click", () => {
      this.jcClient.connector.resync();
      console.log("resync sent");
    });

    this.volumeSlider?.addEventListener("input", (e: Event) => {
      this.updateVolume((e.target as HTMLInputElement).value);
    });

    this.tempoSlider?.addEventListener("change", (e: Event) => {
      this.updateBpm((e.target as HTMLInputElement).value);
    });

    this.tempoVal?.addEventListener("dblclick", () => {
      if (this.tempoVal) this.tempoVal.readOnly = false;
    });
    this.tempoVal?.addEventListener("blur", () => {
      if (this.tempoVal) this.tempoVal.readOnly = true;
    });
    this.tempoVal?.addEventListener("input", (e: Event) => {
      this.updateBpm((e.target as HTMLInputElement).value);
    });

    this.swingSlider?.addEventListener("input", (e: Event) => {
      const pct = parseFloat((e.target as HTMLInputElement).value);
      this.updateSwing(pct);
    });

    if (this.sequencer) {
      this.sequencer.render();
    }

    this.scheduleSequence();

    // Auto-Join Jam Session when opening a shared Invite URL (?session=303-XXXX&token=YYYY)
    window.addEventListener("DOMContentLoaded", () => {
      const paramsUrl = new URLSearchParams(window.location.search);
      const sessionParam = paramsUrl.get("session") || paramsUrl.get("s");
      const tokenParam = paramsUrl.get("token") || paramsUrl.get("t");

      if (sessionParam && tokenParam) {
        // Switch to JAM tab automatically
        const tabButtons = document.querySelectorAll<HTMLButtonElement>(
          "#tab-control .tab-strip button"
        );
        tabButtons.forEach((btn) => {
          if (btn.textContent?.trim().toUpperCase() === "JAM") {
            btn.click();
          }
        });

        // Open Join panel and auto-connect
        const sessionInput = document.getElementById(
          "jam-join-session-input"
        ) as HTMLInputElement | null;
        const tokenInput = document.getElementById(
          "jam-join-token-input"
        ) as HTMLInputElement | null;
        const joinPanel = document.getElementById("jam-join-panel");
        if (joinPanel) joinPanel.style.display = "flex";
        if (sessionInput) sessionInput.value = sessionParam.toUpperCase();
        if (tokenInput) tokenInput.value = tokenParam;

        this.jcClient.join(sessionParam, tokenParam).catch((err: unknown) => {
          const errEl = document.getElementById("jam-join-error");
          if (errEl) {
            errEl.textContent = err instanceof Error ? err.message : "Could not auto-join session";
            errEl.style.display = "block";
          }
        });
      }
    });
  }

  scheduleSequence(): void {
    // Tone.js Repeat Loop — locked to Transport ticks for multi-peer beat alignment
    Tone.Transport.scheduleRepeat((time: number) => {
      const sixteenthTicks = Tone.Time("16n").toTicks();
      const tickStep = Math.floor(Math.max(0, Tone.Transport.ticks) / sixteenthTicks) % 16;
      const stepIdx = Number.isFinite(tickStep) ? tickStep : this.currentStep % 16;

      // Update Step UI Highlights
      Tone.Draw.schedule(() => {
        this.drawStep(stepIdx, time);
      }, time);

      this.playStep(stepIdx, time);

      this.currentStep = (stepIdx + 1) % 16;
    }, "16n");
  }

  drawStep(stepIdx: number, _time: number): void {
    this.sequencer?.turnStepLedOff();
    this.sequencer?.turnStepLedOn(stepIdx);

    if (this.displayStep) {
      this.displayStep.textContent = `STEP: ${String(stepIdx + 1).padStart(2, "0")}/16`;
      this.displayStep.classList.toggle("highlight", stepIdx === 0);
    }

    const timestamp = performance.now();
    if (stepIdx % 4 === 0) {
      if (this.lastBeatTimes.length > 4) {
        this.lastBeatTimes.shift();
      }
      this.lastBeatTimes.push({ position: Tone.Transport.position, timestamp });
    }
  }

  playStep(stepIdx: number, time: number): void {
    if (!this.sequencer) return;
    Object.keys(this.audioGraph.devices.instruments).forEach((instrumentName) => {
      const pattern = this.sequencer!.instrumentPatterns[instrumentName];
      const stepData = pattern?.[stepIdx];
      if (stepData && stepData.gate) {
        const noteFreq = stepData.note
          ? `${stepData.note}${stepData.octave ?? ""}`
          : this.audioGraph.devices.instruments[instrumentName].padNote;
        this.playNote(instrumentName, noteFreq, stepData, "16n", time);

        const velocity = stepData.accent ? 1 : 0.8;
        const duration = "16n";
        if (noteFreq !== undefined) {
          this.jcClient.connector.playNote(instrumentName, noteFreq, velocity, duration, time);
        }
      }
    });
  }
}
