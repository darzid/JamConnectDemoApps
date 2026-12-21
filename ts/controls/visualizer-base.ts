export interface VisualizerBaseOptions {
  bgColor?: string;
}

export interface ConnectableAudioSource {
  connect(destination: unknown): unknown;
}

export class VisualizerBase {
  protected _rafId: number | null = null;
  input: ConnectableAudioSource;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  protected _bgColor: string;

  constructor(
    input: ConnectableAudioSource,
    canvasElementId: string,
    options: VisualizerBaseOptions = {}
  ) {
    this.input = input;
    const canvas = document.getElementById(canvasElementId) as HTMLCanvasElement | null;
    if (!canvas) {
      throw new Error(`No canvas element found with id "${canvasElementId}"`);
    }

		let rect: DOMRect = canvas.getBoundingClientRect();
    canvas.style.width = rect.width;
    canvas.style.height = rect.height;
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error(`Could not obtain 2D context for canvas "${canvasElementId}"`);
    }
    this.canvas = canvas;
    this.ctx = ctx;
    this._bgColor = options.bgColor || "#091209";
  }

  start(): void {
    this.drawVisualizer();
  }

  stop(): void {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  drawVisualizer(): void {
    this.clearCanvas();
    this.draw();
    this._rafId = requestAnimationFrame(() => this.drawVisualizer());
  }

  draw(): void {}

  clearCanvas(): void {
    this.ctx.fillStyle = this._bgColor;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
