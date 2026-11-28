/**
 * Ambient declarations for browser-loaded third-party libraries (Tone.js, Html5Qrcode, QRCode).
 * Remove or replace with npm package imports if bundling these libraries directly.
 */

interface ToneAudioNodeLike {
  connect(destination: unknown, outputNum?: number, inputNum?: number): this;
  toDestination(): this;
  numberOfOutputs?: number;
}

interface ToneGainLike extends ToneAudioNodeLike {
  gain: { value: number };
}

interface ToneMeterLike extends ToneAudioNodeLike {
  getValue(): number | number[];
}

interface ToneAnalyserLike extends ToneAudioNodeLike {
  getValue(): Float32Array;
}

interface ToneTimeLike {
  toTicks(): number;
}

interface ToneTransportGlobal {
  state: 'started' | 'stopped' | 'paused' | string;
  bpm: { value: number };
  swing: number;
  swingSubdivision: string;
  ticks: number;
  seconds: number;
  position: string | number;
  PPQ?: number;
  start(time?: number | string, offset?: number | string): void;
  stop(time?: number | string): void;
  on(event: string, callback: (...args: unknown[]) => void): void;
  scheduleRepeat(callback: (time: number) => void, interval: string | number): number;
}

interface ToneGlobal {
  now(): number;
  start(): Promise<void>;
  Transport: ToneTransportGlobal;
  Time(value: string | number): ToneTimeLike;
  Draw: {
    schedule(callback: () => void, time: number): void;
  };
  Gain: new (gain?: number) => ToneGainLike;
  Split: new (channels?: number) => ToneAudioNodeLike;
  Merge: new (channels?: number) => ToneAudioNodeLike;
  Meter: new (options?: { smoothing?: number; normalRange?: boolean; channels?: number }) => ToneMeterLike;
  Waveform: new (size?: number) => ToneAnalyserLike;
  FFT: new (options?: { size?: number; normalRange?: boolean; smoothing?: number }) => ToneAnalyserLike;
}

interface Html5QrcodeInstance {
  start(
    cameraIdOrConfig: string | { facingMode: string },
    configuration: {
      fps?: number;
      qrbox?: (viewfinderWidth: number, viewfinderHeight: number) => { width: number; height: number };
      videoConstraints?: MediaTrackConstraints;
    },
    qrCodeSuccessCallback: (decodedText: string) => void | Promise<void>,
    qrCodeErrorCallback: (errorMessage: string) => void
  ): Promise<void>;
  stop(): Promise<void>;
  clear(): Promise<void> | void;
}

interface Html5QrcodeConstructor {
  new (elementId: string): Html5QrcodeInstance;
}

interface QRCodeConstructor {
  new (
    element: HTMLElement,
    options: {
      text: string;
      width?: number;
      height?: number;
      colorDark?: string;
      colorLight?: string;
      correctLevel?: number;
    }
  ): unknown;
  CorrectLevel: {
    L: number;
    M: number;
    Q: number;
    H: number;
  };
}

declare const Tone: ToneGlobal;
declare const Html5Qrcode: Html5QrcodeConstructor;
declare const QRCode: QRCodeConstructor;
