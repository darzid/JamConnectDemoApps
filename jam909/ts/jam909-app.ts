import { Jam909AudioGraph, DrumVoiceLike } from "./jam909-audiograph.ts";
import { Jam909Sequencer } from "./jam909-sequencer.ts";
import { JamConnectApp } from "../../ts/jamconnect-app.ts";
import { AudioParameterDefinition } from "../../ts/jamconnect-audiograph.ts";
import { SequencerStep } from "../../ts/jamconnect-sequencer.ts";
import { ReductionMeter } from "../../ts/controls/reduction-meter.ts";

declare const lucide: { createIcons(): void } | undefined;

export class Jam909App extends JamConnectApp {
  jam909AudioGraph: Jam909AudioGraph;
  renderDebounceTimers: Record<string, ReturnType<typeof setTimeout>>;

  mixerToggle: HTMLInputElement | null;
  nonMixerKnobs: NodeListOf<HTMLElement>;
  nonMixerElements: NodeListOf<HTMLElement>;
  deviceKnobs: NodeListOf<HTMLElement>;
  deviceKnobTitleButtons: NodeListOf<HTMLElement>;

  constructor() {
    const audioGraph = new Jam909AudioGraph();
    super("jam909", audioGraph, {
      visualizerStrokeColor: "#FBBF24",
      visualizerBackgroundColor: "#151B24",
      themeColorName: "amber"
    });
    this.jam909AudioGraph = audioGraph;

    super.registerServiceWorker("/jam909/jam909-service-worker.js", "/jam909/");
    this.renderDebounceTimers = {};

    this.sequencer = new Jam909Sequencer(this.jcClient, this.jam909AudioGraph, this.themeColorName);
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

    this.mixerToggle = document.getElementById("mixer-toggle") as HTMLInputElement | null;
    this.nonMixerKnobs = document.querySelectorAll<HTMLElement>(".non-mixer-knob");
    this.nonMixerElements = document.querySelectorAll<HTMLElement>(".non-mixer-element");
    this.deviceKnobs = document.querySelectorAll<HTMLElement>(".device-knobs");
    this.deviceKnobTitleButtons = document.querySelectorAll<HTMLElement>(".device-knobs-title");
    this.deviceKnobTitleButtons.forEach((button) => {
      button.title = button.innerText;
    });
    this.mixerToggle?.addEventListener("click", () => this.expandCollapseAllDevices());
    
    this.compReductionMeter = new ReductionMeter(this.audioGraph.devices.effects.compressor, "comp-reductionmeter-canvas", { direction: "Horizontal" });
    this.limiterReductionMeter = new ReductionMeter(this.audioGraph.devices.effects.limiter, "limiter-reductionmeter-canvas", { direction: "Horizontal" });
    
  }

  get mixerMode(): boolean {
    return this.mixerToggle?.checked ?? false;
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
  	const mixerKnobs = {
  		"compressor": "threshold",
  		"limiter": "threshold",
  		"reverb": "decay",
  		"distortion": "distortion",
  		"*": "level"
  	};
  	
  	let isMixerKnob = false;
  	if (mixerKnobs[deviceName] && mixerKnobs[deviceName] === parameterName) 
  		isMixerKnob = true;
  	else if (!mixerKnobs[deviceName] && mixerKnobs["*"] === parameterName)
  	  isMixerKnob = true;
  	
    let knobClass = isMixerKnob ? "mixer-knob" : "non-mixer-knob";
    if (parameterName === "level")
    	knobClass += " can-disable";

    return `
      <div class="device-knob ${knobClass} flex flex-col items-center gap-0.5">
        <span class="non-mixer-element font-label text-[10px] uppercase tracking-wider text-light-on-surface">${parameterName.toUpperCase()}</span>
        <div class="w-12 h-12 rounded-full metal-knob-bezel p-1 flex items-center justify-center">
          <div id="${deviceName}.${parameterName}" data-value="1" class="knob-dial w-full h-full rounded-full bg-oled-surface border border-oled-outline relative">
            <span class="absolute top-1 left-1/2 -translate-x-1/2 w-1 h-2.5 rounded-full bg-oled-blue"></span>
          </div>
        </div>
        <span class="non-mixer-element font-mono text-[10px] tabular-nums text-light-on-surface mb-1" data-parameter="${deviceName}.${parameterName}">100</span>
      </div>`;
  }

  createParameterSwitch(
    parameterId: string,
    parameterControlMapping: AudioParameterDefinition
  ): void {
    const [deviceName, parameterName] = parameterId.split(".");
    const deviceSwitches = document.getElementById(deviceName + "-knobs");
    
    const options = Array.isArray(parameterControlMapping.options)
      ? (parameterControlMapping.options as string[])
      : [];
    const optionNames = Array.isArray(parameterControlMapping.optionNames)
      ? (parameterControlMapping.optionNames as string[])
      : options;

    if (deviceSwitches) {
      console.log("createParameterSwitch", options)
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
      <div class="device-switch non-mixer-knob flex flex-wrap items-center justify-between gap-gutter-sm">
        <span class="font-label text-label-sm uppercase tracking-wider text-light-on-surface">${parameterName.toUpperCase()}</span>
        <div id="${deviceName}.${parameterName}" class="items-center inline-flex flex-wrap rounded-sm bg-metal-silver-dark border border-metal-silver-border p-gutter-xs gap-gutter-xs">${buttonsHtml}</div>
      </div>`;
  }
  
  onAudioInitialized(): void {
    super.onAudioInitialized();
    this.compReductionMeter.start();
    this.limiterReductionMeter.start();
  }
  
  expandCollapseAllDevices(): void {
    const isMixer = this.mixerMode;
    this.deviceKnobs.forEach((container) => container.classList.toggle("expanded", !isMixer));
    this.deviceKnobTitleButtons.forEach((button) => {
      button.innerText = isMixer ? "🔻" + button.title : button.title;
    });
    this.nonMixerKnobs.forEach((nonMixerKnob) => nonMixerKnob.classList.toggle("hidden", isMixer));
    this.nonMixerElements.forEach((nonMixerElement) =>
      nonMixerElement.classList.toggle("hidden", isMixer)
    );
  }

  expandCollapseDevice(padBtn: HTMLElement): void {
    const parent = padBtn.parentElement;
    if (!parent) return;
    padBtn.innerText = padBtn.innerText.startsWith("🔻")
      ? "🔺️" + padBtn.title
      : "🔻" + padBtn.title;
    const isExpanded = padBtn.innerText.startsWith("🔺️");
    parent.classList.toggle("expanded", isExpanded);
    const instrumentNonMixerKnobs = parent.querySelectorAll<HTMLElement>(".non-mixer-knob");
    instrumentNonMixerKnobs.forEach((knob) => knob.classList.toggle("hidden"));

    const instrumentNonMixerElements = parent.querySelectorAll<HTMLElement>(".non-mixer-element");
    instrumentNonMixerElements.forEach((element) => element.classList.toggle("hidden"));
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
    Object.keys(this.jam909AudioGraph.devices.instruments).forEach((name) => {
      if (this.jam909AudioGraph.devices.instruments[name].padNote === String(note)) {
        console.log("playing drum " + name);
        this.playDrum(name, Tone.now(), (velocity ?? 0) > 120);
      } else {
        console.log("No drum found for note " + note);
      }
    });
  }

  onReceiveMidiControlChange(
    appName: string | undefined,
    channel: number | undefined,
    controlNumber: number | undefined,
    controlName: string | undefined,
    value: unknown,
    _time: number | undefined
  ): void {
    if (appName !== "jamMIDI") return;

    console.log(
      "onReceiveMidiControlChange " + controlName + " -> " + value,
      appName,
      channel,
      controlNumber
    );
  }

  playNote(
    instrumentName: string,
    _note: string | undefined,
    stepData: SequencerStep,
    _duration: string,
    time: number
  ): void {
    this.playDrum(instrumentName, time, Boolean(stepData.accent));
  }

  playDrum(instrumentName: string, time: number, accent: boolean): void {
    const isLive = this.jam909AudioGraph.liveMode[instrumentName];
    const velocity = accent ? 1 : 0.7;

    // Hi-hat choke group: CH stops OH immediately
    if (instrumentName === "CH") {
      const ohLive = this.jam909AudioGraph.devices.instruments.OH as DrumVoiceLike | undefined;
      const ohPlayer = this.jam909AudioGraph.players.OH;
      if (ohLive && ohLive.triggerRelease) ohLive.triggerRelease(time);
      if (ohPlayer) ohPlayer.stop(time);
    }

    if (isLive) {
      // User is currently tweaking this voice: fire the live synth
      const instrument = this.jam909AudioGraph.devices.instruments[
        instrumentName
      ] as DrumVoiceLike | undefined;
      if (instrument) {
        this.jam909AudioGraph.playDrum(instrument, time, velocity);
      }
    } else {
      // Normal playback: fire pre-rendered sample (zero DSP cost)
      const player = this.jam909AudioGraph.players[instrumentName];
      if (player && player.loaded) {
        player.start(time, 0);
      }
    }
  }

  onParameterChange(
    parameterId: string,
    parameterControlMapping: AudioParameterDefinition,
    parameterValue: unknown,
    parameterDisplayValue: string | null = null
  ): void {
    const [instrumentName] = parameterId.split(".");

    if (this.jam909AudioGraph.devices.instruments[instrumentName]) {
      // 1. Instantly switch to live synthesis if this drum has a live voice
      if (this.jam909AudioGraph.liveMode[instrumentName] !== undefined) {
        this.jam909AudioGraph.liveMode[instrumentName] = true;
      }

      // 2. Update the live DSP parameters in real-time
      this.jam909AudioGraph.updateParameterValue(parameterId, parameterValue);

      // 3. Clear pending debounce timer
      if (this.renderDebounceTimers[instrumentName]) {
        clearTimeout(this.renderDebounceTimers[instrumentName]);
      }

      // 4. Set debounce to render the new sample when user stops tweaking
      this.renderDebounceTimers[instrumentName] = setTimeout(async () => {
        const buttons = document.querySelectorAll<HTMLButtonElement>(
          `button[data-pad-inst="${instrumentName}"]`
        );
        buttons.forEach((button) => button.classList.add("rendering"));

        const newBuffer = await this.jam909AudioGraph.renderDrumBuffer(
          instrumentName,
          this.jam909AudioGraph.params
        );
        this.jam909AudioGraph.players[instrumentName].buffer = newBuffer;

        // Smoothly return to low-CPU sampled playback
        this.jam909AudioGraph.liveMode[instrumentName] = false;
        buttons.forEach((button) => button.classList.remove("rendering"));

        console.log("Created sample " + instrumentName);
      }, 400); // 400ms pause after last tweak
    }

    super.onParameterChange(
      parameterId,
      parameterControlMapping,
      parameterValue,
      parameterDisplayValue
    );
  }

  async run(): Promise<void> {
    await super.run();

    // Initialize Lucide Icons
    lucide?.createIcons();

    // Handle Live Pad & Quantized Note Triggers (Local & Remote)
    this.jcClient.connector.onPadTriggered = (...args: unknown[]) => {
      // Local triggerPad passes 5 args: (instrument, note, velocity, scheduledTime, extra)
      // Remote PAD_PLAY passes 6 args: (appName, instrument, note, velocity, scheduledTime, extra)
      const isRemote = args.length >= 6;
      const instrument = String(isRemote ? args[1] : args[0]);
      const velocity = Number((isRemote ? args[3] : args[2]) ?? 0.85);
      const scheduledTime = Number((isRemote ? args[4] : args[3]) ?? Tone.now());
      const playAt = Math.max(Tone.now(), scheduledTime || Tone.now());
      this.playDrum(instrument, playAt, velocity >= 0.9);
    };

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

    // Bind Live Jam Pads in the JAM Tab
    document.querySelectorAll<HTMLButtonElement>("button.jam-pad").forEach((padBtn) => {
      padBtn.addEventListener("pointerdown", async (e: PointerEvent) => {
        if (this.tabControl.activeTab === "SOUND" && this.mixerMode) {
          this.expandCollapseDevice(padBtn);
          return;
        }

        e.preventDefault();
        await this.audioGraph.initializeAudio();
        const inst = padBtn.dataset.padInst;
        if (!inst) return;
        const note = padBtn.dataset.padNote;
        const snapSelect = document.getElementById("jam-snap-select") as HTMLSelectElement | null;
        const snapStrength = snapSelect ? parseFloat(snapSelect.value) : 0;
        this.jcClient.connector.triggerPad(
          this.jcClient.connector.appName,
          inst,
          note,
          0.8,
          snapStrength
        );
      });
    });
  }
}

const app = new Jam909App();
app.run();
