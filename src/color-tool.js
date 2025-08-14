import { hslToRgb, rgbToHsl, rgbToHex, hexToRgb } from './color-utils.js';

export class ColorTool extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = { h: 0, s: 100, l: 50 };
    this.dragging = false;

    // wheel geometry
    this.size = 200; // svg width/height
    this.cx = 100; // center x
    this.cy = 100; // center y
    this.radius = 90; // ring center radius
    this.thickness = 20; // ring stroke width
    this.innerR = this.radius - this.thickness / 2;
    this.outerR = this.radius + this.thickness / 2;
  }

  connectedCallback() {
    this.render();
    this.createHueWheel();
    this.bindEvents();
    this.updateUI();
  }

  // 0° at 3 o’clock, increasing clockwise (screen coords: +y is down)
  polarToCartesian(cx, cy, r, angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  // SVG arc path, sweep clockwise
  describeArc(cx, cy, r, startAngle, endAngle) {
    const start = this.polarToCartesian(cx, cy, r, startAngle);
    const end = this.polarToCartesian(cx, cy, r, endAngle);
    const delta = (endAngle - startAngle + 360) % 360;
    const largeArcFlag = delta <= 180 ? '0' : '1';
    const sweepFlag = '1'; // clockwise
    return ['M', start.x, start.y, 'A', r, r, 0, largeArcFlag, sweepFlag, end.x, end.y].join(' ');
  }

  createHueWheel() {
    const svg = this.shadowRoot.querySelector('#hue-wheel');
    // draw 360 one-degree strokes for a smooth wheel
    for (let i = 0; i < 360; i++) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', this.describeArc(this.cx, this.cy, this.radius, i, i + 1));
      path.setAttribute('stroke', `hsl(${i}, 100%, 50%)`);
      path.setAttribute('stroke-width', this.thickness);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'butt');
      svg.appendChild(path);
    }
  }

  bindEvents() {
    const sat = this.shadowRoot.querySelector('#saturation');
    const light = this.shadowRoot.querySelector('#lightness');
    const hslInput = this.shadowRoot.querySelector('#hsl-input');
    const rgbInput = this.shadowRoot.querySelector('#rgb-input');
    const hexInput = this.shadowRoot.querySelector('#hex-input');
    const svg = this.shadowRoot.querySelector('#hue-wheel');

    sat.addEventListener('input', (e) => {
      this.state.s = +e.target.value;
      this.updateUI();
    });
    light.addEventListener('input', (e) => {
      this.state.l = +e.target.value;
      this.updateUI();
    });

    hslInput.addEventListener('change', (e) => {
      const match = e.target.value.match(/hsl\((\d+),\s*(\d+)%?,\s*(\d+)%?\)/i);
      if (!match) return;
      this.state.h = this.clamp(+match[1], 0, 360);
      this.state.s = this.clamp(+match[2], 0, 100);
      this.state.l = this.clamp(+match[3], 0, 100);
      this.updateUI();
    });

    rgbInput.addEventListener('change', (e) => {
      const match = e.target.value.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/i);
      if (!match) return;
      const [h, s, l] = rgbToHsl(
        this.clamp(+match[1], 0, 255),
        this.clamp(+match[2], 0, 255),
        this.clamp(+match[3], 0, 255),
      );
      Object.assign(this.state, { h, s, l });
      this.updateUI();
    });

    hexInput.addEventListener('change', (e) => {
      const rgb = hexToRgb(e.target.value);
      if (!rgb) return;
      const [h, s, l] = rgbToHsl(...rgb);
      Object.assign(this.state, { h, s, l });
      this.updateUI();
    });

    const handleHueSelect = (clientX, clientY) => {
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      // Only react if close to the ring (optional guard)
      if (dist < this.innerR || dist > this.outerR) return;

      // atan2 gives 0° at +x (right), increasing clockwise because +y is down.
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle < 0) angle += 360;
      this.state.h = Math.round(angle);
      this.updateUI();
    };

    // Use pointer events for mouse + touch
    svg.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      svg.setPointerCapture(e.pointerId);
      handleHueSelect(e.clientX, e.clientY);
    });
    svg.addEventListener('pointermove', (e) => {
      if (this.dragging) handleHueSelect(e.clientX, e.clientY);
    });
    svg.addEventListener('pointerup', (e) => {
      this.dragging = false;
      svg.releasePointerCapture(e.pointerId);
    });
    svg.addEventListener('pointercancel', () => {
      this.dragging = false;
    });
  }

  clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  updateUI() {
    const { h, s, l } = this.state;
    const rgb = hslToRgb(h, s, l);
    const hex = rgbToHex(...rgb);

    // sync inputs
    this.shadowRoot.querySelector('#saturation').value = s;
    this.shadowRoot.querySelector('#lightness').value = l;
    this.shadowRoot.querySelector('#hsl-input').value = `hsl(${h}, ${s}%, ${l}%)`;
    this.shadowRoot.querySelector('#rgb-input').value = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
    this.shadowRoot.querySelector('#hex-input').value = hex;

    // preview
    this.shadowRoot.querySelector('#color-display').style.background = hex;

    // move marker on the wheel
    const marker = this.shadowRoot.querySelector('#hue-marker');
    const { x, y } = this.polarToCartesian(this.cx, this.cy, this.radius, h);
    marker.setAttribute('cx', x);
    marker.setAttribute('cy', y);
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
          display: block;
          padding: 1rem;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          width: 280px;
          box-shadow: 0 1px 2px rgba(0,0,0,.04);
        }
        input[type="range"] { width: 100%; }
        label { display:block; font-size:12px; color:#6b7280; margin-bottom:4px; }
        .input-group { margin-bottom: 10px; }
        .field { width:100%; padding:8px; border:1px solid #e5e7eb; border-radius:8px; }
        #color-display {
          width: 100%;
          height: 52px;
          margin-top: 10px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
        }
        #wheel-wrap { display:flex; justify-content:center; margin-bottom:10px; }
        #hue-wheel { cursor: crosshair; }
        #hue-marker { filter: drop-shadow(0 0 2px rgba(0,0,0,.6)); }
      </style>

      <div id="wheel-wrap">
        <svg id="hue-wheel" width="${this.size}" height="${this.size}" viewBox="0 0 ${this.size} ${this.size}" aria-label="Hue wheel" role="slider">
          <circle id="hue-marker" r="6" fill="#fff" stroke="#000" stroke-width="1"/>
        </svg>
      </div>

      <div class="input-group">
        <label>Saturation</label>
        <input type="range" id="saturation" min="0" max="100" />
      </div>
      <div class="input-group">
        <label>Lightness</label>
        <input type="range" id="lightness" min="0" max="100" />
      </div>

      <div class="input-group">
        <input class="field" type="text" id="hsl-input" placeholder="hsl(0, 100%, 50%)" />
      </div>
      <div class="input-group">
        <input class="field" type="text" id="rgb-input" placeholder="rgb(255, 0, 0)" />
      </div>
      <div class="input-group">
        <input class="field" type="text" id="hex-input" placeholder="#ff0000" />
      </div>

      <div id="color-display" aria-label="Selected color preview"></div>
    `;
  }
}

customElements.define('color-tool', ColorTool);
