import { Logger } from './log';
import { JamConnector, JamConnectClient } from 'https://darzid.github.io/JamConnect/jamconnect.ts';
import {Jam303AudioGraph } from '../jam303/ts/jam303-audiograph.ts';
import {Jam303Sequencer } from '../jam303/ts/jam303-sequencer.ts';

let jc = new JamConnector("test", Tone, {enableLogging: true});
jc.playNote("tb303", "C3", 1, "16n", 0);
console.log("note played");
		
jc.sendMidiNoteOn(1, "C#3", 127);
jc.sendMidiNoteOff(1, "C#3");
console.log("sent midi noteOn + noteOff");
		
jc.sendMidiControlChange(1, 74, "cutoff", 100);
console.log("sent midi control change");
		
let jcClient = new JamConnectClient("jam303", document.getElementById("jamconnect"), true);
let ag = new Jam303AudioGraph();
let seq = new Jam303Sequencer(jcClient, ag, "stone");