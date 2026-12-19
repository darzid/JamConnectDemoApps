/**
 * Reusable SVG Rotary Knob Component (Brushed Metal Bezel + OLED Cap)
 */
export class RotaryKnob {
  constructor(container, opts) {
    this.min = opts.min;
    this.max = opts.max;
    this.defaultValue = opts.value;
    this.currentVal = opts.value;
    this.log = Boolean(opts.log);
    this.format = opts.format || ((v) => v.toFixed(1));
    this.color = opts.color || '#FBBF24';
    this.onChange = opts.onChange || null;

    this._build(container, opts.label);
    this.render(this.currentVal);
  }

  _build(container, label) {
    const wrap = document.createElement('div');
    wrap.className = 'knob-wrap';

    const bezel = document.createElement('div');
    bezel.className = 'w-11 h-11 rounded-full metal-knob-bezel p-0.5 flex items-center justify-center';

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 48 48');
    svg.setAttribute('width', '40');
    svg.setAttribute('height', '40');
    svg.classList.add('knob-svg');

    // OLED dark center cap
    const cap = document.createElementNS(svgNS, 'circle');
    cap.setAttribute('cx', '24');
    cap.setAttribute('cy', '24');
    cap.setAttribute('r', '22');
    cap.setAttribute('fill', '#0A0E14');
    cap.setAttribute('stroke', '#283242');
    cap.setAttribute('stroke-width', '1.5');
    svg.appendChild(cap);

    // Indicator pointer line
    this.pointer = document.createElementNS(svgNS, 'line');
    this.pointer.setAttribute('x1', '24');
    this.pointer.setAttribute('y1', '24');
    this.pointer.setAttribute('x2', '24');
    this.pointer.setAttribute('y2', '7');
    this.pointer.setAttribute('stroke', this.color);
    this.pointer.setAttribute('stroke-width', '2.8');
    this.pointer.setAttribute('stroke-linecap', 'round');
    svg.appendChild(this.pointer);

    bezel.appendChild(svg);

    const lblEl = document.createElement('span');
    lblEl.className = 'font-mono-tech text-[9px] text-oled-on-surface/75 mt-1 tracking-tight';
    lblEl.textContent = label;

    this.valEl = document.createElement('span');
    this.valEl.className = 'font-mono-tech text-[9px] text-oled-on-surface leading-tight';

    wrap.appendChild(bezel);
    wrap.appendChild(lblEl);
    wrap.appendChild(this.valEl);
    container.appendChild(wrap);

    // Pointer drag interaction
    let dragging = false;
    let startY = 0;
    let startNorm = 0;

    svg.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      startY = e.clientY;
      startNorm = this._valToNorm(this.currentVal);
      svg.setPointerCapture(e.pointerId);
    });

    svg.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      const nextNorm = Math.max(0, Math.min(1, startNorm + dy / 130));
      const nextVal = this._normToVal(nextNorm);
      this.render(nextVal);
      if (this.onChange) this.onChange(nextVal);
    });

    const stopDrag = () => { dragging = false; };
    svg.addEventListener('pointerup', stopDrag);
    svg.addEventListener('pointercancel', stopDrag);

    svg.addEventListener('dblclick', () => {
      this.render(this.defaultValue);
      if (this.onChange) this.onChange(this.defaultValue);
    });
  }

  _valToNorm(v) {
    const clamped = Math.max(this.min, Math.min(this.max, v));
    if (this.log && this.min > 0) {
      return (Math.log(clamped) - Math.log(this.min)) / (Math.log(this.max) - Math.log(this.min));
    }
    return (clamped - this.min) / (this.max - this.min);
  }

  _normToVal(n) {
    const cn = Math.max(0, Math.min(1, n));
    if (this.log && this.min > 0) {
      return this.min * Math.pow(this.max / this.min, cn);
    }
    return this.min + cn * (this.max - this.min);
  }

  render(v) {
    this.currentVal = Math.max(this.min, Math.min(this.max, v));
    const norm = this._valToNorm(this.currentVal);
    const angle = -135 + norm * 270;
    this.pointer.setAttribute('transform', `rotate(${angle} 24 24)`);
    this.valEl.textContent = this.format(this.currentVal);
  }

  setValue(v) {
    this.render(v);
  }
}
