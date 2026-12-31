export interface ParameterRange {
  min?: number;
  max?: number;
  step?: number;
  displayValueMultiplier?: number;
  displayValueUnit?: string;
}

export interface AudioParameterDefinition {
  deviceParameter: string;
  value?: unknown;
  range?: ParameterRange;
  min?: number;
  max?: number;
  options?: unknown;
  boolean?: boolean;
  midiControlMapping?: number;
  [key: string]: unknown;
}

export type AudioGraphParameters = Record<string, Record<string, AudioParameterDefinition>>;
export type AudioGraphParameterValues = Record<string, Record<string, unknown>>;

export interface AudioDeviceLike {
  name?: string;
  padNote?: string;
  connect(destination: unknown): unknown;
  triggerAttack?(note: string | number, velocity?: number, time?: number): void;
  triggerRelease?(note: string | number, time?: number): void;
  [key: string]: unknown;
}

export interface AudioDevicesRegistry {
  instruments: Record<string, AudioDeviceLike>;
  modules: Record<string, AudioDeviceLike>;
  effects: Record<string, AudioDeviceLike>;
}

export interface IMidiOutput implements MIDIOutput {
  id: string;
  name?: string;
  send(data: Array, time?: number);
  sendControlChange(ccNumber: number, midiValue: number, channel: number);
}

export class AppMidiOutput implements IMidiOutput {
  constructor(id: string, name?: string) {
    this.id = id;
    this.name = name;
    console.log("AppMidiOutput created ", id, name)
  }

  send(data: Array, time ? : number) {
    console.log("MIDI Send", data, time);
  }
  
  sendControlChange(ccNumber: number, midiValue: number, channel: number) {
    console.log("MIDI Send Control Change", ccNumber, midiValue, channel);
  }
}

export class AudioGraphBase {
  params: AudioGraphParameters;
  isAudioStarted: boolean;
  onAudioInitialized: (() => void) | null;
  devices: AudioDevicesRegistry;
  deviceGains: Record<string, ToneGainLike>;
  groupBus: ToneAudioNodeLike;
  merge: ToneAudioNodeLike;
  masterLevel: ToneGainLike;
  activeMidiInput: MIDIInput | null;
  activeMidiOutput: IMIDIOutput | null;
  
  constructor(parameters: AudioGraphParameters, limiterThreshold?: number = 0, compressorThreshold?: number = 0, compressorRatio?: number = 1) {
    this.params = parameters;
    this.isAudioStarted = false;
    this.onAudioInitialized = null;

    this.devices = {
      instruments: {},
      modules: {},
      effects: {}
    };

    this.deviceGains = {};

    this.groupBus = new Tone.Split(2);
    this.merge = new Tone.Merge();
    this.groupBus.connect(this.merge, 0, 0);
    this.groupBus.connect(this.merge, 1, 1);
    
    this.masterCompressor = new Tone.Compressor(compressorThreshold, compressorRatio);
    this.devices.effects.compressor = this.masterCompressor;
    
    this.merge.connect(this.masterCompressor);
    console.log(`Compressor threshold=${compressorThreshold}, ratio=${compressorRatio}`);
    
    this.masterLimiter = new Tone.Limiter(limiterThreshold);
    this.devices.effects.limiter = this.masterLimiter;
    
    this.masterCompressor.connect(this.masterLimiter);
    
    let makeupGainLevel = limiterThreshold != 0 ? -limiterThreshold : 1;
    this.makeupGain = new Tone.Gain(makeupGainLevel);
    Object.defineProperty(this.masterLimiter, "makeup", {
      get: () => this.makeupGain.gain.value,
      set: (val: number) => {
        this.makeupGain.gain.value = val;
      }
    });
    
    console.log("Makeup gain: " + (this.makeupGain.gain.value));
    this.masterLimiter.connect(this.makeupGain);
    
    this.masterLevel = new Tone.Gain();
    this.makeupGain.connect(this.masterLevel);

   //) console.log("groupbus outputs", this.groupBus.numberOfOutputs);
    
    this.isPlaying = false;
  }

  get volume(): number {
    return this.masterLevel.gain.value;
  }
  set volume(value: number) {
    this.masterLevel.gain.value = value;
  }

  get output(): ToneGainLike {
    return this.masterLevel;
  }

  connect(destination: unknown): void {
    this.output.connect(destination);
  }

  toDestination(): void {
    this.output.toDestination();
  }

  async initializeAudio(): Promise<void> {
    if (this.isAudioStarted) return;
    try {
      console.log("initializing audio")
      await Tone.start();
      this.isAudioStarted = true;

      console.log("setting up midi clock")
      await this.setupMidiClock();
      
      if (this.onAudioInitialized) {
        this.onAudioInitialized();
      }
      console.log("audio initialized")
    }
    catch (err) {
      console.error(err);
    }
  }
  
        // Wire to a user gesture (required by Web Audio & Web MIDI)
  async setupMidiClock() {
  }

  start(): boolean {
    if (this.isPlaying) return false;
    this.isPlaying = true;
    const startMessage = [ 0xFA ];
  /*  if (this.activeMidiOutput)
    	this.activeMidiOutput.send(startMessage);*/
    return true;
  }
  
  stop(): boolean {
    if (!this.isPlaying) return false;
    this.isPlaying = false;
   /* const stopMessage = [ 0xFC ];
    if (this.activeMidiOutput)
    	this.activeMidiOutput.send(stopMessage);*/
    return true;
  };
  
  getDeviceByName(name: string): AudioDeviceLike {
    let device = this.devices.instruments[name];
    if (device) return device;
    device = this.devices.modules[name];
    if (device) return device;
    device = this.devices.effects[name];
    if (device) return device;
    throw new Error(`No device found with name ${name}`);
  }

  getInstrumentByMidiChannel(midiChannel: number): AudioDeviceLike | undefined {
    const instrumentName = Object.keys(this.devices.instruments)[midiChannel - 1];
    return instrumentName ? this.devices.instruments[instrumentName] : undefined;
  }

  getParameterValues(): AudioGraphParameterValues {
    const parameterValues: AudioGraphParameterValues = {};
    Object.keys(this.params).forEach((deviceName) => {
      parameterValues[deviceName] = {};
      Object.keys(this.params[deviceName]).forEach((parameterName) => {
        parameterValues[deviceName][parameterName] = this.params[deviceName][parameterName].value;
      });
    });
    return parameterValues;
  }

  setParameterValues(parameterValues: AudioGraphParameterValues): void {
    Object.keys(parameterValues).forEach((deviceName) => {
      Object.keys(parameterValues[deviceName]).forEach((parameterName) => {
        if (this.params[deviceName]?.[parameterName]) {
          this.params[deviceName][parameterName].value =
            parameterValues[deviceName][parameterName];
        }
      });
    });
  }

  updateParameterValue(parameterId: string, parameterValue: unknown): void {
    const [deviceName, parameterName] = parameterId.split(".");
    this.updateDeviceParameterValue(deviceName, parameterName, parameterValue);
  }

  updateDeviceParameterValue(
    deviceName: string,
    parameterName: string,
    parameterValue: unknown
  ): void {
    AudioGraphBase.updateDeviceParameter(
      this.getDeviceByName(deviceName),
      this.params[deviceName][parameterName].deviceParameter,
      parameterValue
    );
    this.params[deviceName][parameterName].value = parameterValue;
  }

  getParameterMidiControlMapping(parameterId: string): number | undefined {
    const [deviceName, parameterName] = parameterId.split(".");
    return this.params[deviceName]?.[parameterName]?.midiControlMapping;
  }

  getMidiControlParameter(midiCc: number): string | null {
    for (const deviceName of Object.keys(this.params)) {
      for (const parameterName of Object.keys(this.params[deviceName])) {
        const mapping = this.params[deviceName][parameterName].midiControlMapping;
        if (mapping !== undefined && mapping === midiCc) {
          return `${deviceName}.${parameterName}`;
        }
      }
    }
    return null;
  }

  convertNormalizedValue(parameterId: string, normalizedValue: number): number {
    const [deviceName, parameterName] = parameterId.split(".");
    const param = this.params[deviceName][parameterName];
    if (param.range) {
      const min = param.range.min ?? param.min ?? 0;
      const max = param.range.max ?? param.max ?? 1;
      const range = max - min;
      return min + normalizedValue * range;
    }
    return normalizedValue;
  }

  getMidiValue(parameterId: string, value: number): number {
    const [deviceName, parameterName] = parameterId.split(".");
    const param = this.params[deviceName][parameterName];
    if (param.range) {
      const min = param.range.min ?? param.min ?? 0;
      const max = param.range.max ?? param.max ?? 1;
      const range = max - min;
      return parseInt(((value - min) / range) * 127);
    }
    return value;
  }
  
  onMidiNoteOn(channel: number, note: string | number, velocity: number, time?: number): void {
    console.log("onMidiNoteOn " + note, channel, velocity, time);
    const instrument = this.getInstrumentByMidiChannel(channel);
    instrument?.triggerAttack?.(note, velocity, time);
  }

  onMidiNoteOff(channel: number, note: string | number, time?: number): void {
    console.log("onMidiNoteOff " + note, channel, time);
    const instrument = this.getInstrumentByMidiChannel(channel);
    instrument?.triggerRelease?.(note, time);
  }

  onMidiControlChange(
    channel: number,
    controlNumber: number,
    controlName: string,
    value: number,
    _time?: number
  ): void {
    console.log(
      "onReceiveMidiControlChange " + controlName + " -> " + value,
      channel,
      controlNumber
    );
    const parameterId = this.getMidiControlParameter(controlNumber);
    if (parameterId) {
      this.updateParameterValue(parameterId, value);
    }
  }

  static createDeviceGain(
    groupBus: ToneAudioNodeLike,
    device: AudioDeviceLike,
    level: number,
    effectDevice: AudioDeviceLike | null = null,
    effectLevel = 0
  ): ToneGainLike {
    const deviceGain = new Tone.Gain(level);
    device.connect(deviceGain);
    deviceGain.connect(groupBus);
    Object.defineProperty(device, "level", {
      get: () => deviceGain.gain.value,
      set: (value: number) => {
        deviceGain.gain.value = value;
      }
    });
    if (effectDevice && effectDevice.name) {
      const effectGain = new Tone.Gain(effectLevel);
      deviceGain.connect(effectGain);
      effectGain.connect(effectDevice);
      Object.defineProperty(device, effectDevice.name.toLowerCase(), {
        get: () => effectGain.gain.value,
        set: (value: number) => {
          effectGain.gain.value = value;
        }
      });
    }

    return deviceGain;
  }

  static createDeviceSend(
    _groupBus: ToneAudioNodeLike,
    device: AudioDeviceLike,
    deviceGain: ToneGainLike,
    effectDevice: AudioDeviceLike,
    effectLevel = 0
  ): void {
    const effectGain = new Tone.Gain(effectLevel);
    deviceGain.connect(effectGain);
    effectGain.connect(effectDevice);
    if (effectDevice.name) {
      Object.defineProperty(device, effectDevice.name.toLowerCase(), {
        get: () => effectGain.gain.value,
        set: (value: number) => {
          effectGain.gain.value = value;
        }
      });
    }
  }

  static getDeviceParameter(device: AudioDeviceLike, parameterPath: string): unknown {
    const parts = parameterPath.split(".");
    const name = parts[parts.length - 1];
    const parameterContext = AudioGraphBase.getDeviceParameterParent(device, parameterPath);
    return parameterContext[name];
  }

  static getDeviceParameterParent(
    device: AudioDeviceLike,
    parameterPath: string
  ): Record<string, unknown> {
    const parts = parameterPath.split(".");
    let parameterContext: Record<string, unknown> = device;
    for (let partIndex = 0; partIndex < parts.length - 1; partIndex++) {
      parameterContext = parameterContext[parts[partIndex]] as Record<string, unknown>;
    }
    return parameterContext;
  }

  static updateDeviceParameter(
    device: AudioDeviceLike,
    parameterPath: string,
    value: unknown
  ): void {
    const parts = parameterPath.split(".");
    const parameterName = parts[parts.length - 1];
    const parameterParent = AudioGraphBase.getDeviceParameterParent(device, parameterPath);
    parameterParent[parameterName] = value;
  }

  static getDeviceParameterValue(device: AudioDeviceLike, parameterPath: string): unknown {
    const parts = parameterPath.split(".");
    const parameterName = parts[parts.length - 1];
    try {
      const parameterParent = AudioGraphBase.getDeviceParameterParent(device, parameterPath);
      return parameterParent[parameterName];
    } catch (error) {
      const stack = error instanceof Error ? error.stack : undefined;
      console.error("Error " + String(error), stack, device);
      return undefined;
    }
  }
}
