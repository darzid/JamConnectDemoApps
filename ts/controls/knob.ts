export class Knob {
  id: string;
  knob: HTMLElement;
  onChange: (value: number) => void;
  min: number;
  max: number;
  range: number;

  isDragging: boolean;
  activePointerId: number | null;
  startY: number;

  private _boundPointerMove: (e: PointerEvent) => void;
  private _boundPointerUp: (e: PointerEvent) => void;

  constructor(
    id: string,
    onChange: (value: number) => void,
    defaultValue: number,
    min: number,
    max: number
  ) {
    this.id = id;
    const el = document.getElementById(id);
    if (!el) throw new Error("No knob found for parameter " + id);
    this.knob = el;
    this.onChange = onChange;
    this.min = min;
    this.max = max;
    this.range = Math.abs(max - min);

    this.isDragging = false;
    this.activePointerId = null;
    this.startY = 0;

    this._boundPointerMove = (e: PointerEvent) => this.onPointerMove(e);
    this._boundPointerUp = (e: PointerEvent) => this.onPointerUp(e);

    this.knob.addEventListener("pointerdown", (e: PointerEvent) => this.onPointerDown(e));

    this.value = defaultValue;
  }

  get value(): number {
    return parseFloat(this.knob.dataset.value ?? "0");
  }
  set value(value: number) {
    this.knob.dataset.value = String(value);
    this.updateRotation();
    this.onChange(value);
  }

  get normalizedValue(): number {
    return this.range === 0 ? 0 : (this.value - this.min) / this.range;
  }
  set normalizedValue(value: number) {
    this.value = this.min + value * this.range;
  }

  get angle(): number {
    return -135 + this.normalizedValue * 270;
  }

  updateRotation(): void {
    this.knob.style.transform = `rotate(${this.angle}deg)`;
  }

  onPointerDown(e: PointerEvent): void {
    if (this.activePointerId !== null) return;
    this.isDragging = true;
    this.activePointerId = e.pointerId;
    this.startY = e.clientY;

    // Bind this pointer to this element even outside its bounds
    this.knob.setPointerCapture(e.pointerId);

    document.addEventListener("pointermove", this._boundPointerMove);
    document.addEventListener("pointerup", this._boundPointerUp);
  }

  onPointerMove(e: PointerEvent): void {
    if (!this.isDragging) return;
    if (e.pointerId !== this.activePointerId) return;

    const currentY = e.clientY;
    const deltaY = this.startY - currentY;
    this.startY = currentY;

    this.normalizedValue = Math.min(1, Math.max(0, this.normalizedValue + deltaY * 0.008));
    this.updateRotation();
    this.onChange(this.value);
  }

  onPointerUp(e: PointerEvent): void {
    if (!this.isDragging) return;
    if (e.pointerId !== this.activePointerId) return;
    this.knob.releasePointerCapture(e.pointerId);

    this.activePointerId = null;
    this.isDragging = false;

    document.removeEventListener("pointermove", this._boundPointerMove);
    document.removeEventListener("pointerup", this._boundPointerUp);
  }
}
