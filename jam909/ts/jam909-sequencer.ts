import { JamConnectClient } from "https://darzid.github.io/JamConnect/jamconnect.ts";
import { SequencerBase, SequencerStep } from "../../ts/jamconnect-sequencer.ts";
import { Jam909AudioGraph } from "./jam909-audiograph.ts";

export interface Jam909Step extends SequencerStep {
  gate: boolean;
  accent: boolean;
}

export class Jam909Sequencer extends SequencerBase {
  constructor(
    jcClient: JamConnectClient,
    audioGraph: Jam909AudioGraph,
    themeColorName: string
  ) {
    super(jcClient, audioGraph, themeColorName);

    this.addStepButton("gate", "emerald", "GATE", "OFF");
    this.addStepButton("accent", "amber", "ACC", "---");
  }

  createEmptyPattern(): Jam909Step[] {
    return Array.from({ length: 16 }, () => ({ gate: false, accent: false }));
  }
}
