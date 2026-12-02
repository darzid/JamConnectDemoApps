/**
 * Tone.js type augmentations required by JamFM.
 * Works alongside globals.d.ts from JamConnectApps.
 */

interface ToneParamNode {
  value: number | string;
}

interface ToneEnvelopeNode {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

interface ToneChainableAudioNode extends ToneAudioNodeLike {
  chain(...nodes: unknown[]): this;
}

interface ToneFMSynthNode extends ToneChainableAudioNode {
  harmonicity: ToneParamNode;
  modulationIndex: ToneParamNode;
  envelope: ToneEnvelopeNode;
  modulationEnvelope: ToneEnvelopeNode;
  portamento: number;
  triggerAttackRelease(
    note: string | number,
    duration: string | number,
    time?: number | string,
    velocity?: number
  ): void;
  triggerAttack(note: string | number, time?: number | string, velocity?: number): void;
  triggerRelease(time?: number | string): void;
}

interface ToneFilterNode extends ToneAudioNodeLike {
  frequency: ToneParamNode;
  Q: ToneParamNode;
  type: string;
  rolloff: number;
}

interface ToneLFONode extends ToneAudioNodeLike {
  frequency: ToneParamNode;
  amplitude: ToneParamNode;
  start(time?: number | string): this;
  stop(time?: number | string): this;
}

interface ToneDistortionNode extends ToneAudioNodeLike {
  distortion: number;
  wet: ToneParamNode;
}

interface ToneChorusNode extends ToneAudioNodeLike {
  frequency: ToneParamNode;
  feedback: ToneParamNode;
  depth: number;
  wet: ToneParamNode;
  start(time?: number | string): this;
}

interface TonePingPongDelayNode extends ToneAudioNodeLike {
  delayTime: ToneParamNode;
  feedback: ToneParamNode;
  wet: ToneParamNode;
}

interface ToneReverbNode extends ToneAudioNodeLike {
  preDelay: number;
  decay: number;
  wet: ToneParamNode;
}

interface ToneGlobal {
  FMSynth: new (options?: Record<string, unknown>) => ToneFMSynthNode;
  Filter: new (options?: Record<string, unknown>) => ToneFilterNode;
  LFO: new (frequency?: string | number, min?: number, max?: number) => ToneLFONode;
  Distortion: new (options?: { distortion?: number; wet?: number }) => ToneDistortionNode;
  Chorus: new (options?: {
    frequency?: number | string;
    depth?: number;
    feedback?: number;
    wet?: number;
  }) => ToneChorusNode;
  PingPongDelay: new (options?: {
    delayTime?: string | number;
    feedback?: number;
    wet?: number;
  }) => TonePingPongDelayNode;
  Reverb: new (options?: { preDelay?: number; decay?: number; wet?: number }) => ToneReverbNode;
}
