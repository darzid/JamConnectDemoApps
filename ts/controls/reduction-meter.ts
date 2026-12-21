import {
  VisualizerBase,
  ConnectableAudioSource,
  VisualizerBaseOptions
} from "./visualizer-base.ts";

export const Direction = {
  Horizontal: "Horizontal",
  Vertical: "Vertical"
} as const;

export type ReductionMeterDirection = (typeof Direction)[keyof typeof Direction];

export interface ReductionMeterOptions extends VisualizerBaseOptions {
  direction?: ReductionMeterDirection;
}

export class ReductionMeter extends VisualizerBase {
  TOTAL_BLOCKS: number;
  MIN_DB: number;
  MAX_DB: number;
  GAP: number;
  meter: ToneMeterLike;
  private _direction: ReductionMeterDirection;

  constructor(
    input: ConnectableAudioSource,
    canvasElementId: string,
    options: ReductionMeterOptions = {}
  ) {
    super(input, canvasElementId, options);

    this.TOTAL_BLOCKS = 24;
    this.MIN_DB = 0; // lowest visible reading
    this.MAX_DB = -48; // headroom peak above 0 dB
    this.GAP = 1; // pixel gap between blocks
    
    this._direction = options.direction || Direction.Horizontal;
  }

  draw(): void {
    // meter.getValue() returns level in decibels (dB)
    const rawValue = this.input.reduction;

    // If stereo or multichannel, getValue() returns an array; take the peak
    const value = Array.isArray(rawValue) ? Math.max(...rawValue) : rawValue;

    const blockWidth =
      this._direction === Direction.Horizontal
        ? (this.canvas.width - (this.TOTAL_BLOCKS - 1) * this.GAP) / this.TOTAL_BLOCKS
        : this.canvas.width;

    const blockHeight =
      this._direction === Direction.Horizontal
        ? this.canvas.height
        : (this.canvas.height - (this.TOTAL_BLOCKS - 1) * this.GAP) / this.TOTAL_BLOCKS;

    for (let i = 0; i < this.TOTAL_BLOCKS; i++) {
      // Calculate the threshold dB value for this specific block
      const blockDb = this.MIN_DB + (i / (this.TOTAL_BLOCKS - 1)) * (this.MAX_DB - this.MIN_DB);
      const isActive = value >= blockDb;

      this.setFillStyle(blockDb, isActive);
			this.ctx.beginPath();
      if (this._direction === Direction.Horizontal) {
        const x = i * (blockWidth + this.GAP);
        //this.ctx.fillRect(x, 0, blockWidth, blockHeight);
        let rx = blockWidth / 2;
        let ry = blockHeight / 2;
        let cx = x + rx;
        let cy = 0 + ry;
        this.ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      } else {
        const y = i * (blockHeight + this.GAP);
       // this.ctx.fillRect(0, y, blockWidth, blockHeight);
        
        let rx = blockWidth / 2;
        let ry = blockHeight / 2;
        let cx = 0 + rx;
        let cy = y + ry;
        this.ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      }
      this.ctx.fill();
    }
  }

  setFillStyle(blockDb: number, blockIsActive: boolean): void {
    let onColor: string;
    let offColor: string;
    offColor = "#7DD3FC"; //"#22c55e"; // Bright Green
    onColor = "#0D638C"; //  ""#0f2e1b"; // Dim Green

    this.ctx.fillStyle = blockIsActive ? onColor : offColor;
  }
}
