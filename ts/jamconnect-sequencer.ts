import { JamConnectClient } from "https://darzid.github.io/JamConnect/jamconnect.ts";
import { AudioGraphBase, AudioGraphParameterValues } from "./jamconnect-audiograph";

export interface SequencerStep {
  gate?: boolean;
  note?: string;
  octave?: number | string;
  accent?: boolean;
  slide?: boolean;
  [controlName: string]: unknown;
}

export type InstrumentPatterns = Record<string, SequencerStep[]>;

export interface SequencerPreset {
  name: string;
  bpm: number;
  swing: number;
  patterns: InstrumentPatterns;
  parameters: AudioGraphParameterValues;
}

export interface StepSelectControlConfig {
  themeColorName: string;
  options: Record<string, string>;
  className: string;
  activeText?: undefined;
  inactiveText?: undefined;
  activeClass?: undefined;
  inactiveClass?: undefined;
}

export interface StepButtonControlConfig {
  themeColorName: string;
  activeText: string;
  inactiveText: string;
  activeClass: string;
  inactiveClass: string;
  options?: undefined;
  className?: undefined;
}

export type StepControlConfig = StepSelectControlConfig | StepButtonControlConfig;

export class SequencerBase {
  jcClient: JamConnectClient;
  audioGraph: AudioGraphBase;
  themeColorName: string;
  sequencerGrid: HTMLElement | null;
  grid: HTMLElement | null;
  instrumentPatterns: InstrumentPatterns;
  stepButtons: Record<string, HTMLButtonElement>;
  selectedInstrumentName: string;
  stepControls: Record<string, StepControlConfig>;
  ledElements: Array<HTMLElement | null>;
  prevStepIdx: number;

  onBpmChangeRequest: ((bpm: number) => void) | null;
  onSwingChangeRequest: ((swing: number) => void) | null;
  onParameterChangeRequest:
    | ((deviceName: string, parameterName: string, parameterValue: unknown) => void)
    | null;

  presets: Record<string, SequencerPreset>;

  presetSelect: HTMLSelectElement | null;
  clearPatternBtn: HTMLButtonElement | null;
  clearPresetBtn: HTMLButtonElement | null;
  savePresetDialog: HTMLElement | null;
  presetNameInput: HTMLInputElement | null;
  savePresetBtn: HTMLButtonElement | null;
  savePresetOkBtn: HTMLButtonElement | null;
  savePresetCancelBtn: HTMLButtonElement | null;
  exportPresetBtn: HTMLButtonElement | null;
  loadPresetDialog: HTMLElement | null;
  importPresetBtn: HTMLButtonElement | null;
  presetFileInput: HTMLInputElement | null;

  constructor(
    jcClient: JamConnectClient,
    audioGraph: AudioGraphBase,
    themeColorName: string,
    defaultPresets: Record<string, SequencerPreset | InstrumentPatterns> | null = null
  ) {
    this.jcClient = jcClient;
    this.audioGraph = audioGraph;
    this.themeColorName = themeColorName;
    this.sequencerGrid = document.getElementById("sequencer-grid");
    this.grid = document.getElementById("grid");
    this.instrumentPatterns = {};
    this.stepButtons = {};
    this.selectedInstrumentName = "";
    this.stepControls = {};
    this.ledElements = [];
    this.prevStepIdx = -1;

    this.onBpmChangeRequest = null;
    this.onSwingChangeRequest = null;
    this.onParameterChangeRequest = null;

    this.selectedInstrumentName = Object.keys(this.audioGraph.devices.instruments)[0] ?? "";
    this.clearPreset(false);

    this.presets = {};

    if (defaultPresets) {
      const mutablePresets = this.presets as Record<string, SequencerPreset | InstrumentPatterns>;
      Object.keys(defaultPresets).forEach((presetName) => {
        mutablePresets[presetName] = defaultPresets[presetName];
        this.convertPresetIfNeeded(mutablePresets, presetName);
      });
    }
    const userPresets = this.loadUserPresets();
    Object.keys(userPresets).forEach((presetName) => {
      this.presets[presetName] = userPresets[presetName];
    });

    this.presetSelect = document.getElementById("preset-select") as HTMLSelectElement | null;
    this.clearPatternBtn = document.getElementById("clear-pattern-btn") as HTMLButtonElement | null;
    this.clearPresetBtn = document.getElementById("clear-preset-btn") as HTMLButtonElement | null;
    this.savePresetDialog = document.getElementById("save-preset-dialog");
    this.presetNameInput = document.getElementById("preset-name-input") as HTMLInputElement | null;
    this.savePresetBtn = document.getElementById("save-preset-btn") as HTMLButtonElement | null;
    this.savePresetOkBtn = document.getElementById("save-preset-ok-btn") as HTMLButtonElement | null;
    this.savePresetCancelBtn = document.getElementById(
      "save-preset-cancel-btn"
    ) as HTMLButtonElement | null;
    this.exportPresetBtn = document.getElementById("export-preset-btn") as HTMLButtonElement | null;
    this.loadPresetDialog = document.getElementById("load-preset-dialog");
    this.importPresetBtn = document.getElementById("import-preset-btn") as HTMLButtonElement | null;
    this.presetFileInput = document.getElementById("preset-file-input") as HTMLInputElement | null;

    if (this.presetSelect) {
      Object.keys(this.presets).forEach((presetName) => {
        this.presetSelect!.innerHTML += `<option value="${presetName}">${presetName}</option>`;
      });

      this.presetSelect.addEventListener("change", (e: Event) => {
        const presetName = (e.target as HTMLSelectElement).value;
        this.presetSelected(presetName);
      });
    }

    this.clearPatternBtn?.addEventListener("click", () => {
      this.instrumentPatterns[this.selectedInstrumentName] = this.createEmptyPattern();
      this.patternChanged(this.selectedInstrumentName, this.selectedInstrumentPattern, "clear");
      if (this.isSingleInstrument && this.presetSelect) {
        this.presetSelect.value = "";
      }
    });

    this.clearPresetBtn?.addEventListener("click", () => {
      this.clearPreset();
      if (this.presetSelect) this.presetSelect.value = "";
    });

    this.savePresetBtn?.addEventListener("click", () => {
      if (this.presetNameInput && this.presetSelect) {
        this.presetNameInput.value = this.presetSelect.value;
      }
      if (this.savePresetOkBtn && this.presetNameInput) {
        this.savePresetOkBtn.disabled = this.presetNameInput.value === "";
      }
      if (this.savePresetDialog) {
        this.savePresetDialog.style.display = "flex";
      }
    });

    this.presetNameInput?.addEventListener("input", () => {
      if (this.savePresetOkBtn && this.presetNameInput) {
        this.savePresetOkBtn.disabled = this.presetNameInput.value === "";
      }
    });

    this.savePresetOkBtn?.addEventListener("click", () => {
      if (this.presetNameInput) {
        this.savePattern(this.presetNameInput.value);
      }
      if (this.savePresetDialog) {
        this.savePresetDialog.style.display = "none";
      }
    });

    this.savePresetCancelBtn?.addEventListener("click", () => {
      if (this.savePresetDialog) {
        this.savePresetDialog.style.display = "none";
      }
    });

    this.exportPresetBtn?.addEventListener("click", () => {
      this.exportPreset();
    });

    this.presetFileInput?.addEventListener("change", async (e: Event) => this.importPreset(e));
    this.importPresetBtn?.addEventListener("click", () => {
      this.presetFileInput?.click();
    });
  }

  get instrumentCount(): number {
    return Object.keys(this.audioGraph.devices.instruments).length;
  }
  get isSingleInstrument(): boolean {
    return this.instrumentCount === 1;
  }
  get selectedInstrumentPattern(): SequencerStep[] {
    return this.instrumentPatterns[this.selectedInstrumentName];
  }

  get bpm(): number {
    return Math.round(Tone.Transport.bpm.value);
  }
  set bpm(value: number) {
    this.onBpmChangeRequest?.(value);
  }

  get swing(): number {
    return Math.round(Tone.Transport.swing * 100);
  }
  set swing(value: number) {
    this.onSwingChangeRequest?.(value);
  }

  get parameters(): AudioGraphParameterValues {
    return this.audioGraph.getParameterValues();
  }

  isSequenceEmpty(): boolean {
    for (const instrumentName of Object.keys(this.audioGraph.devices.instruments)) {
      const instrumentPattern = this.instrumentPatterns[instrumentName];
      if (!instrumentPattern) continue;
      for (let step = 0; step < 16; step++) {
        if (instrumentPattern[step]?.gate) {
          return false;
        }
      }
    }
    return true;
  }

  clearPreset(notify = true): void {
    Object.keys(this.audioGraph.devices.instruments).forEach((instrumentName) => {
      this.instrumentPatterns[instrumentName] = this.createEmptyPattern();
      if (notify) {
        this.patternChanged(instrumentName, this.instrumentPatterns[instrumentName], "clear");
      }
    });
  }

  presetSelected(presetName: string): void {
    if (!this.presets[presetName]) return;
    const preset = JSON.parse(JSON.stringify(this.presets[presetName])) as SequencerPreset;

    console.log("Preset selected: " + preset.name);
    this.swing = parseInt(String(preset.swing), 10);
    this.bpm = parseInt(String(preset.bpm), 10);

    Object.keys(preset.parameters).forEach((deviceName) => {
      Object.keys(preset.parameters[deviceName]).forEach((parameterName) => {
        try {
          this.onParameterChangeRequest?.(
            deviceName,
            parameterName,
            preset.parameters[deviceName][parameterName]
          );
        } catch {
          console.error("Error processing preset parameter " + deviceName + "." + parameterName);
        }
      });
    });

    this.instrumentPatterns = preset.patterns;
    Object.keys(this.audioGraph.devices.instruments).forEach((instrumentName) => {
      if (!this.instrumentPatterns[instrumentName]) {
        this.instrumentPatterns[instrumentName] = this.createEmptyPattern();
      }
      this.patternChanged(instrumentName, this.instrumentPatterns[instrumentName], presetName);
    });
  }

  addStepSelect(
    name: string,
    themeColorName: string,
    optionValues: string[],
    optionTexts: string[] | null = null
  ): void {
    const options: Record<string, string> = {};
    for (let optionIndex = 0; optionIndex < optionValues.length; optionIndex++) {
      options[optionValues[optionIndex]] = optionTexts
        ? optionTexts[optionIndex]
        : optionValues[optionIndex];
    }

    this.stepControls[name] = {
      themeColorName,
      options,
      className: ` w-full bg-slate-950 text-[10px] font-mono border border-slate-700 rounded px-2 py-1 my-2 outline-none cursor-pointer text-${themeColorName}-400 focus:border-${themeColorName}-500`
    };
  }

  addStepButton(
    name: string,
    themeColorName: string,
    activeText: string,
    inactiveText: string
  ): void {
    const buttonClass =
      "w-full h-6 rounded text-[10px] font-bold transition flex items-center justify-center";
    const buttonInactiveClass = " bg-slate-800 text-slate-500 border border-slate-700";
    const buttonActiveClass = " text-slate-950 shadow-md";

    this.stepControls[name] = {
      themeColorName,
      activeText,
      inactiveText,
      activeClass:
        buttonClass +
        buttonActiveClass +
        ` bg-${themeColorName}-600 shadow-${themeColorName}-900/50`,
      inactiveClass: buttonClass + buttonInactiveClass
    };
  }

  getStepButtonText(name: string, isActive: boolean): string {
    const ctrl = this.stepControls[name];
    return isActive ? (ctrl.activeText ?? "") : (ctrl.inactiveText ?? "");
  }

  getStepButtonClass(name: string, isActive: boolean): string {
    const ctrl = this.stepControls[name];
    return isActive ? (ctrl.activeClass ?? "") : (ctrl.inactiveClass ?? "");
  }

  render(): void {
    if (this.instrumentCount > 1) {
      const instrumentSelect = document.getElementById(
        "instrument-select"
      ) as HTMLSelectElement | null;
      if (instrumentSelect) {
        Object.keys(this.audioGraph.devices.instruments).forEach((instrumentName) => {
          instrumentSelect.innerHTML += `<option value="${instrumentName}">${instrumentName}</option>`;
        });

        instrumentSelect.addEventListener("change", (e: Event) => {
          this.selectedInstrumentName = (e.target as HTMLSelectElement).value;
          this.patternChanged(
            this.selectedInstrumentName,
            this.selectedInstrumentPattern,
            this.selectedInstrumentName
          );
          this.sequencerGrid?.scroll(0, 0);
        });
      }
    }

    this.createGrid();

    if (this.presetSelect?.value) {
      const presetName = this.presetSelect.value;
      this.presetSelected(presetName);
    }

    this.ledElements = Array.from({ length: 16 }, (_, i) =>
      document.getElementById(`step-led-${i}`)
    );
  }

  turnStepLedOff(): void {
    if (this.prevStepIdx !== -1 && this.ledElements[this.prevStepIdx]) {
      this.ledElements[this.prevStepIdx]!.classList.remove(
        `bg-${this.themeColorName}-400`,
        "scale-125"
      );
      this.ledElements[this.prevStepIdx]!.classList.add("bg-slate-950");
    }
  }

  turnStepLedOn(stepIndex: number): void {
    if (this.ledElements[stepIndex]) {
      this.ledElements[stepIndex]!.classList.remove("bg-slate-950");
      this.ledElements[stepIndex]!.classList.add(`bg-${this.themeColorName}-400`, "scale-125");
      this.prevStepIdx = stepIndex;
    }
  }

  createGrid(): void {
    if (!this.grid) return;
    for (let stepIndex = 0; stepIndex < 16; stepIndex++) {
      let stepHtml = `
        <div id="step-${stepIndex}" class="items-center" style="display: flex; flex-direction: column">
           <span class="text-[9px] font-mono text-slate-500 mb-0.5">${stepIndex + 1}</span>
           <div id="step-led-${stepIndex}" class="w-4 h-3 rounded-full bg-slate-950 border border-slate-800 transition-all duration-75"></div>`;

      Object.keys(this.stepControls).forEach((controlName) => {
        const isButton = Boolean(this.stepControls[controlName].activeText);
        const controlContainerClass = isButton ? " mb-0.5 mt-1 w-8 h-5 note-button" : " ";
        stepHtml += `<div id="step-${controlName}-${stepIndex}" class="${controlContainerClass}"></div>`;
      });
      stepHtml += "</div>";
      this.grid.innerHTML += stepHtml;
    }

    for (let stepIndex = 0; stepIndex < 16; stepIndex++) {
      this.createStepControls(stepIndex);
    }
  }

  createStepControls(stepIndex: number): void {
    const step = this.selectedInstrumentPattern[stepIndex];
    Object.keys(this.stepControls).forEach((controlName) => {
      const stepControl = this.stepControls[controlName];
      const controlContainer = document.getElementById(`step-${controlName}-${stepIndex}`);
      if (!controlContainer) return;

      if (stepControl.options) {
        const stepSelect = document.createElement("select");
        stepSelect.id = `select-${controlName}-${stepIndex}`;
        stepSelect.className = stepControl.className;

        Object.keys(stepControl.options).forEach((key) => {
          const opt = document.createElement("option");
          opt.value = key;
          opt.textContent = stepControl.options[key];
          if (key === String(step[controlName])) opt.selected = true;
          stepSelect.appendChild(opt);
        });

        stepSelect.addEventListener("change", (e: Event) => {
          this.selectedInstrumentPattern[stepIndex][controlName] = (
            e.target as HTMLSelectElement
          ).value;
          if (!this.jcClient.isApplyingRemoteUpdate) {
            this.jcClient.connector.sendPatternStepUpdate(
              this.selectedInstrumentName,
              stepIndex,
              this.selectedInstrumentPattern[stepIndex]
            );
          }
        });
        controlContainer.appendChild(stepSelect);
      } else {
        const stepButton = document.createElement("button");
        stepButton.id = `btn-${controlName}-${stepIndex}`;
        this.refreshStepButton(step, controlName, stepButton);
        controlContainer.appendChild(stepButton);

        stepButton.addEventListener("click", () =>
          this.stepButtonClicked(stepIndex, controlName, stepButton)
        );
      }
    });
  }

  stepButtonClicked(stepIndex: number, controlName: string, stepButton: HTMLButtonElement): void {
    const step = this.selectedInstrumentPattern[stepIndex];
    step[controlName] = !step[controlName];
    this.refreshStepButton(step, controlName, stepButton);

    if (!this.jcClient.isApplyingRemoteUpdate) {
      this.jcClient.connector.sendPatternStepUpdate(
        this.selectedInstrumentName,
        stepIndex,
        this.selectedInstrumentPattern[stepIndex]
      );
    }
  }

  refresh(): void {
    for (let stepIndex = 0; stepIndex < 16; stepIndex++) {
      const step = this.selectedInstrumentPattern[stepIndex];
      if (step) {
        this.refreshStep(stepIndex, step);
      }
    }
  }

  refreshStep(stepIndex: number, step: SequencerStep): void {
    Object.keys(this.stepControls).forEach((controlName) => {
      const stepControl = this.stepControls[controlName];

      if (stepControl.options) {
        const stepSelect = document.getElementById(
          `select-${controlName}-${stepIndex}`
        ) as HTMLSelectElement | null;
        if (stepSelect) {
          stepSelect.value = String(step[controlName] ?? "");
        }
      } else {
        const stepButton = document.getElementById(
          `btn-${controlName}-${stepIndex}`
        ) as HTMLButtonElement | null;
        if (stepButton) {
          this.refreshStepButton(step, controlName, stepButton);
        }
      }
    });
  }

  refreshStepButton(
    step: SequencerStep,
    buttonName: string,
    stepButton: HTMLButtonElement
  ): void {
    const isActive = Boolean(step[buttonName]);
    stepButton.className = this.getStepButtonClass(buttonName, isActive);
    stepButton.textContent = this.getStepButtonText(buttonName, isActive);
  }

  patternChanged(
    instrumentName: string,
    pattern: SequencerStep[],
    presetOrAction: string | null
  ): void {
    if (this.selectedInstrumentName === instrumentName) {
      this.refresh();
    }

    if (!this.jcClient.isApplyingRemoteUpdate) {
      this.jcClient.connector.sendFullPatternUpdate(instrumentName, pattern, presetOrAction);
    }
  }

  createEmptyPattern(): SequencerStep[] {
    return [];
  }

  savePattern(presetName: string): void {
    if (!presetName) return;

    const userPresets = this.loadUserPresets();
    const isExisting = userPresets[presetName] != null;

    const preset: SequencerPreset = {
      name: presetName,
      bpm: this.bpm,
      swing: this.swing,
      patterns: this.instrumentPatterns,
      parameters: this.audioGraph.getParameterValues()
    };

    userPresets[presetName] = preset;
    this.saveUserPresets(userPresets);
    if (this.presetSelect) {
      if (!isExisting) {
        this.presetSelect.innerHTML += `<option selected value="${presetName}">${presetName}</option>`;
      }
      this.presetSelect.value = presetName;
    }
  }

  loadUserPresets(): Record<string, SequencerPreset> {
    const presetJson = localStorage.getItem(this.jcClient.connector.appName + "UserPresets");
    if (!presetJson) return {};
    let userPresets = JSON.parse(presetJson) as Record<
      string,
      SequencerPreset | InstrumentPatterns
    > | null;
    if (!userPresets) {
      return {};
    }
    let presetsConverted = false;
    Object.keys(userPresets).forEach((presetName) => {
      if (this.convertPresetIfNeeded(userPresets!, presetName)) {
        presetsConverted = true;
      }
    });
    if (presetsConverted) {
      this.saveUserPresets(userPresets as Record<string, SequencerPreset>);
    }
    return userPresets as Record<string, SequencerPreset>;
  }

  convertPresetIfNeeded(
    userPresets: Record<string, SequencerPreset | InstrumentPatterns>,
    presetName: string
  ): boolean {
    let presetConverted = false;
    const entry = userPresets[presetName];
    if (!entry || !("name" in entry) || !entry.name) {
      presetConverted = true;
      // Old preset, convert to new format
      const presetPatterns = entry as InstrumentPatterns;
      const convertedPreset: SequencerPreset = {
        name: presetName,
        bpm: this.bpm,
        swing: this.swing,
        patterns: presetPatterns,
        parameters: this.audioGraph.getParameterValues()
      };
      console.log("Converted preset " + presetName + " to new format", convertedPreset);
      userPresets[presetName] = convertedPreset;
    }
    return presetConverted;
  }

  saveUserPresets(userPresets: Record<string, SequencerPreset>): void {
    localStorage.setItem(
      this.jcClient.connector.appName + "UserPresets",
      JSON.stringify(userPresets)
    );
  }

  exportPreset(): void {
    const presetName = this.presetSelect?.value
      ? this.jcClient.connector.appName + "-" + this.presetSelect.value
      : this.jcClient.connector.appName + "-Preset";

    const preset: SequencerPreset = {
      name: presetName,
      bpm: this.bpm,
      swing: this.swing,
      patterns: this.instrumentPatterns,
      parameters: this.audioGraph.getParameterValues()
    };
    const presetJson = JSON.stringify(preset);

    if (
      window.navigator.userAgent.toString().startsWith("Mozilla/5.0 (Linux; Android 16; SM-A556B")
    ) {
      console.log("Preset download", presetJson);
      return;
    }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(presetJson);
    const a = document.createElement("a");
    a.href = dataStr;
    a.download = `${presetName}.json`;
    a.click();
  }

  async importPreset(_e: Event): Promise<void> {
    if (!this.presetFileInput?.files) return;
    const file = this.presetFileInput.files[0];
    this.presetFileInput.value = "";
    if (!file) return;
    try {
      const reader = new FileReader();
      reader.addEventListener("load", (loadEvent: ProgressEvent<FileReader>) => {
        const contents = loadEvent.target?.result;
        if (typeof contents !== "string") return;
        const preset = JSON.parse(contents) as SequencerPreset | InstrumentPatterns;
        const presetName = file.name.replace(/\.json?$/i, "");

        const userPresets = this.loadUserPresets() as Record<
          string,
          SequencerPreset | InstrumentPatterns
        >;
        const isExisting = userPresets[presetName] != null;
        userPresets[presetName] = preset;
        this.convertPresetIfNeeded(userPresets, presetName);
        this.saveUserPresets(userPresets as Record<string, SequencerPreset>);
        this.presets[presetName] = userPresets[presetName] as SequencerPreset;
        if (this.presetSelect) {
          if (!isExisting) {
            this.presetSelect.innerHTML += `<option selected value="${presetName}">${presetName}</option>`;
          }
          this.presetSelect.value = presetName;
        }
        this.presetSelected(presetName);
      });
      reader.readAsText(file);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      alert(`Could not load ${file.name}: ${message}`);
    } finally {
      if (this.loadPresetDialog) {
        this.loadPresetDialog.style.display = "none";
      }
    }
  }
}
